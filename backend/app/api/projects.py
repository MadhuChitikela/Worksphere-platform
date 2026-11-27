from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.project import Project, ProjectMember, ProjectStatus, ProjectPriority
from app.models.task import Task, TaskStatus
from app.models.activity import ActionType
from app.models.notification import NotificationType
from app.schemas.project import (
    ProjectResponse, 
    ProjectDetailResponse, 
    ProjectCreate, 
    ProjectUpdate, 
    ProjectMemberBase, 
    ProjectMemberResponse
)
from app.api.deps import get_current_user, require_roles
from app.services.activity_service import log_activity
from app.services.notification_service import create_notification

router = APIRouter(prefix="/projects", tags=["Project Management"])

def enrich_project_metrics(project: Project) -> dict:
    total_tasks = len(project.tasks) if project.tasks else 0
    completed_tasks = sum(1 for t in project.tasks if t.status == TaskStatus.COMPLETED.value) if project.tasks else 0
    progress = round((completed_tasks / total_tasks * 100), 1) if total_tasks > 0 else 0.0
    members_count = len(project.members) if project.members else 0

    return {
        "id": project.id,
        "name": project.name,
        "key": project.key,
        "description": project.description,
        "status": project.status,
        "priority": project.priority,
        "start_date": project.start_date,
        "end_date": project.end_date,
        "manager_id": project.manager_id,
        "budget": project.budget,
        "created_at": project.created_at,
        "updated_at": project.updated_at,
        "manager": project.manager,
        "members_count": members_count,
        "tasks_count": total_tasks,
        "completed_tasks_count": completed_tasks,
        "progress_percentage": progress
    }

@router.get("/", response_model=List[ProjectResponse])
def get_projects(
    status_filter: Optional[str] = Query(None, alias="status"),
    priority_filter: Optional[str] = Query(None, alias="priority"),
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Project)

    # Role-based visibility:
    # Admin sees all.
    # PM sees all projects in system (to collaborate or manage) or their own.
    # Employee can see projects they are a member of, or managed projects, or all organization projects (with read-only permissions for non-members).
    # Providing organization-wide visibility fosters collaboration while restricting mutations.
    
    if status_filter:
        query = query.filter(Project.status == status_filter)
    if priority_filter:
        query = query.filter(Project.priority == priority_filter)
    if search:
        s = f"%{search}%"
        query = query.filter(or_(Project.name.ilike(s), Project.key.ilike(s), Project.description.ilike(s)))

    projects = query.order_by(Project.created_at.desc()).all()
    return [enrich_project_metrics(p) for p in projects]

@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = require_roles([RoleEnum.ADMIN.value, RoleEnum.PROJECT_MANAGER.value])
):
    # Check if project key already exists
    existing = db.query(Project).filter(Project.key == data.key.upper()).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Project key '{data.key.upper()}' is already in use.")

    manager_id = data.manager_id or current_user.id

    new_project = Project(
        name=data.name,
        key=data.key.upper(),
        description=data.description,
        status=data.status or ProjectStatus.PLANNING.value,
        priority=data.priority or ProjectPriority.MEDIUM.value,
        start_date=data.start_date,
        end_date=data.end_date,
        manager_id=manager_id,
        budget=data.budget or 0.0
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    # Add initial members if provided
    if data.member_ids:
        for u_id in set(data.member_ids):
            member = ProjectMember(project_id=new_project.id, user_id=u_id, project_role="member")
            db.add(member)
            create_notification(
                db=db,
                user_id=u_id,
                title="Added to New Project",
                message=f"You were added to the project '{new_project.name}' ({new_project.key}).",
                type=NotificationType.PROJECT_UPDATED.value,
                link_url=f"/projects/{new_project.id}"
            )
        db.commit()

    # Log activity
    log_activity(
        db=db,
        action_type=ActionType.CREATED.value,
        details=f"Created project '{new_project.name}' ({new_project.key})",
        user_id=current_user.id,
        project_id=new_project.id
    )

    db.refresh(new_project)
    return enrich_project_metrics(new_project)

@router.get("/{project_id}", response_model=ProjectDetailResponse)
def get_project_details(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    base_metrics = enrich_project_metrics(project)
    
    # Sort activities by newest first
    sorted_activities = sorted(project.activities, key=lambda a: a.created_at, reverse=True)
    # Sort tasks by order_index
    sorted_tasks = sorted(project.tasks, key=lambda t: (t.order_index, t.id))

    return {
        **base_metrics,
        "members": project.members,
        "tasks": sorted_tasks,
        "activities": sorted_activities
    }

@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Authorization check: Admin can update any; PM can update if they are manager or Admin
    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_project_manager = current_user.role and current_user.role.name == RoleEnum.PROJECT_MANAGER.value and project.manager_id == current_user.id

    if not (is_admin or is_project_manager):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to modify this project."
        )

    changes = []
    if data.name is not None and data.name != project.name:
        changes.append(f"name to '{data.name}'")
        project.name = data.name
    if data.key is not None and data.key.upper() != project.key:
        existing_key = db.query(Project).filter(Project.key == data.key.upper(), Project.id != project_id).first()
        if existing_key:
            raise HTTPException(status_code=400, detail="Key already in use by another project")
        project.key = data.key.upper()
    if data.description is not None:
        project.description = data.description
    if data.status is not None and data.status != project.status:
        changes.append(f"status to '{data.status}'")
        project.status = data.status
    if data.priority is not None and data.priority != project.priority:
        changes.append(f"priority to '{data.priority}'")
        project.priority = data.priority
    if data.start_date is not None:
        project.start_date = data.start_date
    if data.end_date is not None:
        project.end_date = data.end_date
    if data.budget is not None:
        project.budget = data.budget
    if data.manager_id is not None and data.manager_id != project.manager_id:
        new_mgr = db.query(User).filter(User.id == data.manager_id).first()
        if new_mgr:
            changes.append(f"manager to {new_mgr.full_name}")
            project.manager_id = data.manager_id

    db.commit()
    db.refresh(project)

    if changes:
        log_activity(
            db=db,
            action_type=ActionType.UPDATED.value,
            details=f"Updated project details: {', '.join(changes)}",
            user_id=current_user.id,
            project_id=project.id
        )

    return enrich_project_metrics(project)

@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_project_manager = current_user.role and current_user.role.name == RoleEnum.PROJECT_MANAGER.value and project.manager_id == current_user.id

    if not (is_admin or is_project_manager):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins or the assigned Project Manager can delete this project."
        )

    project_name = project.name
    db.delete(project)
    db.commit()

    return {"message": f"Project '{project_name}' was successfully deleted."}

@router.post("/{project_id}/members", response_model=ProjectMemberResponse)
def add_project_member(
    project_id: int,
    data: ProjectMemberBase,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Authorization
    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_pm = current_user.role and current_user.role.name == RoleEnum.PROJECT_MANAGER.value and project.manager_id == current_user.id
    if not (is_admin or is_pm):
        raise HTTPException(status_code=403, detail="Forbidden: You cannot assign members to this project")

    # Check user existence
    user = db.query(User).filter(User.id == data.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Check existing membership
    existing = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == data.user_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User is already a member of this project")

    member = ProjectMember(
        project_id=project_id,
        user_id=data.user_id,
        project_role=data.project_role or "member"
    )
    db.add(member)
    db.commit()
    db.refresh(member)

    log_activity(
        db=db,
        action_type=ActionType.MEMBER_ADDED.value,
        details=f"Added {user.full_name} as {member.project_role} to project",
        user_id=current_user.id,
        project_id=project.id
    )

    create_notification(
        db=db,
        user_id=user.id,
        title="Project Assignment",
        message=f"You have been assigned to project '{project.name}' as {member.project_role}.",
        type=NotificationType.PROJECT_UPDATED.value,
        link_url=f"/projects/{project.id}"
    )

    return member

@router.delete("/{project_id}/members/{user_id}")
def remove_project_member(
    project_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_pm = current_user.role and current_user.role.name == RoleEnum.PROJECT_MANAGER.value and project.manager_id == current_user.id
    if not (is_admin or is_pm):
        raise HTTPException(status_code=403, detail="Forbidden: You cannot remove members from this project")

    member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="Project member relationship not found")

    user = member.user
    user_name = user.full_name if user else f"User {user_id}"

    db.delete(member)
    db.commit()

    log_activity(
        db=db,
        action_type=ActionType.MEMBER_REMOVED.value,
        details=f"Removed {user_name} from project",
        user_id=current_user.id,
        project_id=project.id
    )

    return {"message": f"Member {user_name} removed from project"}
