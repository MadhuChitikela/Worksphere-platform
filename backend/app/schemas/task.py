from typing import Optional, List
from datetime import datetime, date
from pydantic import BaseModel
from app.schemas.user import UserBrief
from app.schemas.comment import TaskCommentResponse

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    status: Optional[str] = "todo"
    priority: Optional[str] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = 0.0
    actual_hours: Optional[float] = 0.0
    assignee_id: Optional[int] = None
    order_index: Optional[float] = 0.0

class TaskCreate(TaskBase):
    project_id: int

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assignee_id: Optional[int] = None
    order_index: Optional[float] = None

class TaskStatusUpdate(BaseModel):
    status: str
    order_index: Optional[float] = None

class TaskReorderItem(BaseModel):
    id: int
    status: str
    order_index: float

class TaskReorderRequest(BaseModel):
    tasks: List[TaskReorderItem]

class TaskResponse(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str] = None
    status: str
    priority: str
    due_date: Optional[date] = None
    estimated_hours: float
    actual_hours: float
    creator_id: Optional[int] = None
    assignee_id: Optional[int] = None
    order_index: float
    created_at: datetime
    updated_at: datetime
    assignee: Optional[UserBrief] = None
    creator: Optional[UserBrief] = None

    class Config:
        from_attributes = True

class TaskDetailResponse(TaskResponse):
    comments: List[TaskCommentResponse] = []
