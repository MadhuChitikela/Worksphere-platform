from typing import List, Dict, Any, Optional
from datetime import date
from pydantic import BaseModel
from app.schemas.project import ActivityLogResponse

class MetricOverview(BaseModel):
    total_projects: int
    active_projects: int
    completed_projects: int
    pending_tasks: int
    overdue_tasks: int
    completed_tasks: int
    total_team_members: int
    overall_completion_rate: float

class StatusDistribution(BaseModel):
    name: str
    value: int
    color: str

class ProductivityItem(BaseModel):
    user_id: int
    user_name: str
    completed_tasks: int
    pending_tasks: int
    completion_rate: float

class UpcomingDeadlineItem(BaseModel):
    id: int
    title: str
    project_name: str
    due_date: date
    priority: str
    status: str
    assignee_name: Optional[str] = None

class DashboardAnalyticsResponse(BaseModel):
    metrics: MetricOverview
    project_status_distribution: List[StatusDistribution]
    task_priority_distribution: List[StatusDistribution]
    task_status_distribution: List[StatusDistribution]
    team_productivity: List[ProductivityItem]
    upcoming_deadlines: List[UpcomingDeadlineItem]
    recent_activities: List[ActivityLogResponse]
