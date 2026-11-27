from datetime import date
from typing import List, Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models.user import User
from app.models.project import Project, ProjectStatus
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.activity import ActivityLog
from app.schemas.analytics import (
    DashboardAnalyticsResponse,
    MetricOverview,
    StatusDistribution,
    ProductivityItem,
    UpcomingDeadlineItem
)
from app.schemas.project import ActivityLogResponse
from app.api.deps import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics & Reporting"])

@router.get("/dashboard", response_model=DashboardAnalyticsResponse)
def get_dashboard_analytics(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    today = date.today()

    # 1. Project Counts
    total_projects = db.query(Project).count()
    active_projects = db.query(Project).filter(Project.status == ProjectStatus.ACTIVE.value).count()
    completed_projects = db.query(Project).filter(Project.status == ProjectStatus.COMPLETED.value).count()

    # 2. Task Counts
    total_tasks = db.query(Task).count()
    completed_tasks = db.query(Task).filter(Task.status == TaskStatus.COMPLETED.value).count()
    pending_tasks = db.query(Task).filter(Task.status.in_([
        TaskStatus.TODO.value,
        TaskStatus.IN_PROGRESS.value,
        TaskStatus.REVIEW.value
    ])).count()
    
    # Overdue tasks: due_date < today AND status != completed
    overdue_tasks = db.query(Task).filter(
        Task.due_date < today,
        Task.status != TaskStatus.COMPLETED.value
    ).count()

    # Total Team Members
    total_team_members = db.query(User).filter(User.is_active == True).count()

    # Completion Rate
    overall_completion_rate = round((completed_tasks / total_tasks * 100), 1) if total_tasks > 0 else 0.0

    overview = MetricOverview(
        total_projects=total_projects,
        active_projects=active_projects,
        completed_projects=completed_projects,
        pending_tasks=pending_tasks,
        overdue_tasks=overdue_tasks,
        completed_tasks=completed_tasks,
        total_team_members=total_team_members,
        overall_completion_rate=overall_completion_rate
    )

    # 3. Project Status Distribution
    status_colors = {
        "planning": "#6366f1",  # indigo
        "active": "#2563eb",    # blue
        "on_hold": "#f59e0b",   # amber
        "completed": "#10b981"  # emerald
    }
    proj_statuses = db.query(Project.status, func.count(Project.id)).group_by(Project.status).all()
    project_status_dist = [
        StatusDistribution(
            name=s.replace("_", " ").title(),
            value=count,
            color=status_colors.get(s, "#94a3b8")
        )
        for s, count in proj_statuses
    ]

    # 4. Task Priority Distribution
    priority_colors = {
        "low": "#10b981",       # green
        "medium": "#3b82f6",    # blue
        "high": "#f97316",      # orange
        "critical": "#ef4444"   # red
    }
    task_priorities = db.query(Task.priority, func.count(Task.id)).group_by(Task.priority).all()
    task_priority_dist = [
        StatusDistribution(
            name=p.capitalize(),
            value=count,
            color=priority_colors.get(p, "#94a3b8")
        )
        for p, count in task_priorities
    ]

    # 5. Task Status Distribution
    task_status_colors = {
        "todo": "#94a3b8",
        "in_progress": "#3b82f6",
        "review": "#8b5cf6",
        "completed": "#10b981"
    }
    task_statuses = db.query(Task.status, func.count(Task.id)).group_by(Task.status).all()
    task_status_dist = [
        StatusDistribution(
            name=st.replace("_", " ").title(),
            value=count,
            color=task_status_colors.get(st, "#64748b")
        )
        for st, count in task_statuses
    ]

    # 6. Team Productivity (Users with tasks)
    users = db.query(User).filter(User.is_active == True).all()
    productivity_list = []
    for u in users:
        u_completed = sum(1 for t in u.assigned_tasks if t.status == TaskStatus.COMPLETED.value)
        u_pending = sum(1 for t in u.assigned_tasks if t.status != TaskStatus.COMPLETED.value)
        u_total = u_completed + u_pending
        rate = round((u_completed / u_total * 100), 1) if u_total > 0 else 0.0
        productivity_list.append(
            ProductivityItem(
                user_id=u.id,
                user_name=u.full_name,
                completed_tasks=u_completed,
                pending_tasks=u_pending,
                completion_rate=rate
            )
        )
    # Sort top productivity by total completed tasks
    productivity_list.sort(key=lambda x: (x.completed_tasks, x.completion_rate), reverse=True)

    # 7. Upcoming Deadlines (Next 5 non-completed tasks sorted by due date)
    deadlines = db.query(Task).filter(
        Task.status != TaskStatus.COMPLETED.value,
        Task.due_date != None
    ).order_by(Task.due_date.asc()).limit(6).all()

    upcoming_deadlines = [
        UpcomingDeadlineItem(
            id=d.id,
            title=d.title,
            project_name=d.project.name if d.project else "General",
            due_date=d.due_date,
            priority=d.priority,
            status=d.status,
            assignee_name=d.assignee.full_name if d.assignee else "Unassigned"
        )
        for d in deadlines
    ]

    # 8. Recent Activities (Last 10)
    recent_acts = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(10).all()

    return DashboardAnalyticsResponse(
        metrics=overview,
        project_status_distribution=project_status_dist,
        task_priority_distribution=task_priority_dist,
        task_status_distribution=task_status_dist,
        team_productivity=productivity_list,
        upcoming_deadlines=upcoming_deadlines,
        recent_activities=recent_acts
    )
