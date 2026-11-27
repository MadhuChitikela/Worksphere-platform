from typing import Optional
from sqlalchemy.orm import Session
from app.models.activity import ActivityLog, ActionType

def log_activity(
    db: Session,
    action_type: str,
    details: str,
    user_id: Optional[int] = None,
    project_id: Optional[int] = None,
    task_id: Optional[int] = None
) -> ActivityLog:
    log_entry = ActivityLog(
        action_type=action_type,
        details=details,
        user_id=user_id,
        project_id=project_id,
        task_id=task_id
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry
