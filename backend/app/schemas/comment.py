from typing import Optional
from datetime import datetime
from pydantic import BaseModel
from app.schemas.user import UserBrief

class TaskCommentCreate(BaseModel):
    content: str

class TaskCommentResponse(BaseModel):
    id: int
    task_id: int
    author_id: int
    content: str
    created_at: datetime
    updated_at: datetime
    author: Optional[UserBrief] = None

    class Config:
        from_attributes = True
