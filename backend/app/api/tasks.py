from typing import List, Optional
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.project import Project, ProjectMember
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.activity import ActionType
from app.models.notification import NotificationType
from app.schemas.task import (
    TaskResponse, 
    TaskDetailResponse, 
    TaskCreate, 
    TaskUpdate, 
    TaskStatusUpdate,
    TaskReorderRequest
)
from app.api.deps import get_current_user
from app.services.activity_service import log_activity
from app.services.notification_service import create_notification

router = APIRouter(prefix="/tasks", tags=["Task Management & Kanban"])

@router.get("/", response_model=List[TaskResponse])
def get_tasks(
    project_id: Optional[int] = None,
    status: Optional[str] = None,
    priority: Optional[str] = None,
    assignee_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task)

    if project_id is not None:
        query = query.filter(Task.project_id == project_id)
    if status is not None:
        query = query.filter(Task.status == status)
    if priority is not None:
        query = query.filter(Task.priority == priority)
    if assignee_id is not None:
        query = query.filter(Task.assignee_id == assignee_id)
    if search:
        s = f"%{search}%"
        query = query.filter(or_(Task.title.ilike(s), Task.description.ilike(s)))

    return query.order_by(Task.order_index.asc(), Task.due_date.asc().nullslast()).all()

@router.get("/my-tasks", response_model=List[TaskResponse])
def get_my_tasks(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task).filter(Task.assignee_id == current_user.id)

    if status:
        query = query.filter(Task.status == status)
    if priority:
        query = query.filter(Task.priority == priority)
    if search:
        s = f"%{search}%"
        query = query.filter(or_(Task.title.ilike(s), Task.description.ilike(s)))

    return query.order_by(Task.due_date.asc().nullslast(), Task.created_at.desc()).all()

@router.post("/", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify project exists
    project = db.query(Project).filter(Project.id == data.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Determine max order_index for this status column
    target_status = data.status or TaskStatus.TODO.value
    max_order = db.query(Task.order_index).filter(
        Task.project_id == data.project_id,
        Task.status == target_status
    ).order_by(Task.order_index.desc()).first()

    next_order = (max_order[0] + 1.0) if max_order else 1.0

    new_task = Task(
        project_id=data.project_id,
        title=data.title,
        description=data.description,
        status=target_status,
        priority=data.priority or TaskPriority.MEDIUM.value,
        due_date=data.due_date,
        estimated_hours=data.estimated_hours or 0.0,
        actual_hours=data.actual_hours or 0.0,
        creator_id=current_user.id,
        assignee_id=data.assignee_id,
        order_index=data.order_index if data.order_index else next_order
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    # Log activity
    log_activity(
        db=db,
        action_type=ActionType.CREATED.value,
        details=f"Created task '{new_task.title}' in project '{project.name}'",
        user_id=current_user.id,
        project_id=project.id,
        task_id=new_task.id
    )

    # Notify assignee if assigned
    if new_task.assignee_id and new_task.assignee_id != current_user.id:
        create_notification(
            db=db,
            user_id=new_task.assignee_id,
            title="New Task Assigned",
            message=f"{current_user.full_name} assigned you to '{new_task.title}'.",
            type=NotificationType.TASK_ASSIGNED.value,
            link_url=f"/tasks"
        )

    return new_task

@router.get("/{task_id}", response_model=TaskDetailResponse)
def get_task_details(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Order comments newest last
    sorted_comments = sorted(task.comments, key=lambda c: c.created_at)

    return {
        **task.__dict__,
        "comments": sorted_comments
    }

@router.put("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: int,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_pm = current_user.role and current_user.role.name == RoleEnum.PROJECT_MANAGER.value
    is_assignee = task.assignee_id == current_user.id

    # Permissions: Admin, PM, or Assignee can update
    if not (is_admin or is_pm or is_assignee):
        raise HTTPException(status_code=403, detail="You do not have permission to update this task")

    old_assignee_id = task.assignee_id
    old_status = task.status
    changes = []

    if data.title is not None and data.title != task.title:
        changes.append("title")
        task.title = data.title
    if data.description is not None:
        task.description = data.description
    if data.status is not None and data.status != task.status:
        changes.append(f"status to {data.status}")
        task.status = data.status
    if data.priority is not None and data.priority != task.priority:
        changes.append(f"priority to {data.priority}")
        task.priority = data.priority
    if data.due_date is not None:
        task.due_date = data.due_date
    if data.estimated_hours is not None:
        task.estimated_hours = data.estimated_hours
    if data.actual_hours is not None:
        task.actual_hours = data.actual_hours
    if data.assignee_id is not None and data.assignee_id != task.assignee_id:
        new_user = db.query(User).filter(User.id == data.assignee_id).first()
        assignee_name = new_user.full_name if new_user else str(data.assignee_id)
        changes.append(f"assignee to {assignee_name}")
        task.assignee_id = data.assignee_id
    if data.order_index is not None:
        task.order_index = data.order_index

    db.commit()
    db.refresh(task)

    if changes:
        log_activity(
            db=db,
            action_type=ActionType.UPDATED.value,
            details=f"Updated task '{task.title}': {', '.join(changes)}",
            user_id=current_user.id,
            project_id=task.project_id,
            task_id=task.id
        )

    # If assignee changed, notify new assignee
    if data.assignee_id and data.assignee_id != old_assignee_id and data.assignee_id != current_user.id:
        create_notification(
            db=db,
            user_id=data.assignee_id,
            title="Task Assigned",
            message=f"{current_user.full_name} assigned you to '{task.title}'.",
            type=NotificationType.TASK_ASSIGNED.value,
            link_url="/tasks"
        )

    # If status changed, notify creator or assignee
    if data.status and data.status != old_status:
        recipients = set(filter(None, [task.creator_id, task.assignee_id]))
        recipients.discard(current_user.id)
        for r_id in recipients:
            create_notification(
                db=db,
                user_id=r_id,
                title="Task Status Updated",
                message=f"'{task.title}' status was changed to {data.status} by {current_user.full_name}.",
                type=NotificationType.STATUS_CHANGED.value,
                link_url="/tasks"
            )

    return task

@router.patch("/{task_id}/status", response_model=TaskResponse)
def update_task_status(
    task_id: int,
    data: TaskStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    old_status = task.status
    task.status = data.status
    if data.order_index is not None:
        task.order_index = data.order_index

    db.commit()
    db.refresh(task)

    log_activity(
        db=db,
        action_type=ActionType.STATUS_CHANGE.value,
        details=f"Moved task '{task.title}' from {old_status} to {task.status}",
        user_id=current_user.id,
        project_id=task.project_id,
        task_id=task.id
    )

    # Notify task creator if different from current user
    if task.creator_id and task.creator_id != current_user.id:
        create_notification(
            db=db,
            user_id=task.creator_id,
            title="Task Status Changed",
            message=f"{current_user.full_name} changed '{task.title}' status to {task.status}.",
            type=NotificationType.STATUS_CHANGED.value,
            link_url="/tasks"
        )

    return task

@router.post("/reorder")
def reorder_tasks(
    data: TaskReorderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Bulk update tasks order & status when moved in Kanban board.
    """
    for item in data.tasks:
        db.query(Task).filter(Task.id == item.id).update(
            {"status": item.status, "order_index": item.order_index},
            synchronize_session=False
        )
    db.commit()
    return {"message": "Tasks reordered successfully"}

@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_pm = current_user.role and current_user.role.name == RoleEnum.PROJECT_MANAGER.value
    is_creator = task.creator_id == current_user.id

    if not (is_admin or is_pm or is_creator):
        raise HTTPException(status_code=403, detail="You do not have permission to delete this task")

    title = task.title
    project_id = task.project_id
    db.delete(task)
    db.commit()

    log_activity(
        db=db,
        action_type=ActionType.DELETED.value,
        details=f"Deleted task '{title}'",
        user_id=current_user.id,
        project_id=project_id
    )

    return {"message": f"Task '{title}' was deleted successfully."}
