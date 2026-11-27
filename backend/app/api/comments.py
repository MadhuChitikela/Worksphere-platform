from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User, RoleEnum
from app.models.task import Task
from app.models.comment import TaskComment
from app.models.activity import ActionType
from app.models.notification import NotificationType
from app.schemas.comment import TaskCommentResponse, TaskCommentCreate
from app.api.deps import get_current_user
from app.services.activity_service import log_activity
from app.services.notification_service import create_notification

router = APIRouter(prefix="/comments", tags=["Task Comments"])

@router.get("/task/{task_id}", response_model=List[TaskCommentResponse])
def get_task_comments(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    return db.query(TaskComment).filter(TaskComment.task_id == task_id).order_by(TaskComment.created_at.asc()).all()

@router.post("/task/{task_id}", response_model=TaskCommentResponse, status_code=status.HTTP_201_CREATED)
def add_task_comment(
    task_id: int,
    data: TaskCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    comment = TaskComment(
        task_id=task_id,
        author_id=current_user.id,
        content=data.content
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    # Activity logging
    preview = data.content[:60] + "..." if len(data.content) > 60 else data.content
    log_activity(
        db=db,
        action_type=ActionType.COMMENTED.value,
        details=f"Commented on '{task.title}': \"{preview}\"",
        user_id=current_user.id,
        project_id=task.project_id,
        task_id=task.id
    )

    # Notify assignee and creator if distinct from commenter
    notify_users = set(filter(None, [task.assignee_id, task.creator_id]))
    notify_users.discard(current_user.id)
    for u_id in notify_users:
        create_notification(
            db=db,
            user_id=u_id,
            title="New Comment on Task",
            message=f"{current_user.full_name} commented on '{task.title}': \"{preview}\"",
            type=NotificationType.COMMENT_ADDED.value,
            link_url="/tasks"
        )

    return comment

@router.delete("/{comment_id}")
def delete_task_comment(
    comment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    comment = db.query(TaskComment).filter(TaskComment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")

    is_admin = current_user.role and current_user.role.name == RoleEnum.ADMIN.value
    is_author = comment.author_id == current_user.id

    if not (is_admin or is_author):
        raise HTTPException(status_code=403, detail="Forbidden: You cannot delete this comment")

    db.delete(comment)
    db.commit()
    return {"message": "Comment deleted successfully"}
