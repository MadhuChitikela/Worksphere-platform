from typing import Optional, List
from datetime import datetime, date
from pydantic import BaseModel
from app.schemas.user import UserBrief
from app.schemas.task import TaskResponse

class ProjectMemberBase(BaseModel):
    user_id: int
    project_role: Optional[str] = "member"

class ProjectMemberResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    project_role: str
    joined_at: datetime
    user: Optional[UserBrief] = None

    class Config:
        from_attributes = True

class ProjectBase(BaseModel):
    name: str
    key: str
    description: Optional[str] = None
    status: Optional[str] = "planning"
    priority: Optional[str] = "medium"
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    manager_id: Optional[int] = None
    budget: Optional[float] = 0.0

class ProjectCreate(ProjectBase):
    member_ids: Optional[List[int]] = []

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    key: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    manager_id: Optional[int] = None
    budget: Optional[float] = None

class ProjectResponse(BaseModel):
    id: int
    name: str
    key: str
    description: Optional[str] = None
    status: str
    priority: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    manager_id: Optional[int] = None
    budget: Optional[float] = 0.0
    created_at: datetime
    updated_at: datetime
    manager: Optional[UserBrief] = None
    members_count: Optional[int] = 0
    tasks_count: Optional[int] = 0
    completed_tasks_count: Optional[int] = 0
    progress_percentage: Optional[float] = 0.0

    class Config:
        from_attributes = True

class ActivityLogResponse(BaseModel):
    id: int
    project_id: Optional[int] = None
    task_id: Optional[int] = None
    user_id: Optional[int] = None
    action_type: str
    details: str
    created_at: datetime
    user: Optional[UserBrief] = None

    class Config:
        from_attributes = True

class ProjectDetailResponse(ProjectResponse):
    members: List[ProjectMemberResponse] = []
    tasks: List[TaskResponse] = []
    activities: List[ActivityLogResponse] = []
