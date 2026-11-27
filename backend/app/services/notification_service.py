from typing import Optional
from sqlalchemy.orm import Session
from app.models.notification import Notification, NotificationType

def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    type: str = NotificationType.SYSTEM.value,
    link_url: Optional[str] = None
) -> Notification:
    notification = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=type,
        link_url=link_url,
        is_read=False
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification
