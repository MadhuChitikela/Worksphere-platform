from datetime import datetime, date, timedelta
from sqlalchemy.orm import Session
from app.models.user import Role, User, RoleEnum
from app.models.project import Project, ProjectMember, ProjectStatus, ProjectPriority
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.comment import TaskComment
from app.models.notification import Notification, NotificationType
from app.models.activity import ActivityLog, ActionType
from app.utils.security import get_password_hash

def seed_database(db: Session) -> None:
    # 1. Seed Roles if missing
    roles_data = [
        {"name": RoleEnum.ADMIN.value, "description": "System Administrator with organization-wide management rights"},
        {"name": RoleEnum.PROJECT_MANAGER.value, "description": "Project Manager with project creation and team orchestration rights"},
        {"name": RoleEnum.EMPLOYEE.value, "description": "Team Member with task execution and collaboration rights"},
    ]
    
    role_map = {}
    for r in roles_data:
        existing = db.query(Role).filter(Role.name == r["name"]).first()
        if not existing:
            existing = Role(name=r["name"], description=r["description"])
            db.add(existing)
            db.commit()
            db.refresh(existing)
        role_map[existing.name] = existing

    # Check if database is already seeded
    if db.query(User).count() > 0:
        return

    # 2. Seed Users
    users_data = [
        {
            "email": "admin@worksphere.io",
            "username": "admin",
            "password": "Admin@123",
            "full_name": "Eleanor Vance (Admin)",
            "role_id": role_map[RoleEnum.ADMIN.value].id,
            "department": "Executive Management",
            "job_title": "Chief Operations Officer",
            "phone": "+1 (555) 019-2831",
            "avatar_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150"
        },
        {
            "email": "pm@worksphere.io",
            "username": "marcus_pm",
            "password": "Manager@123",
            "full_name": "Marcus Sterling (PM)",
            "role_id": role_map[RoleEnum.PROJECT_MANAGER.value].id,
            "department": "Product Management",
            "job_title": "Senior Technical Project Manager",
            "phone": "+1 (555) 014-9923",
            "avatar_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150"
        },
        {
            "email": "sarah.pm@worksphere.io",
            "username": "sarah_pm",
            "password": "Manager@123",
            "full_name": "Sarah Chen (PM)",
            "role_id": role_map[RoleEnum.PROJECT_MANAGER.value].id,
            "department": "Engineering Management",
            "job_title": "Lead Agile Program Manager",
            "phone": "+1 (555) 017-4822",
            "avatar_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150"
        },
        {
            "email": "dev@worksphere.io",
            "username": "alex_dev",
            "password": "Dev@123",
            "full_name": "Alex Rivera",
            "role_id": role_map[RoleEnum.EMPLOYEE.value].id,
            "department": "Core Platform Engineering",
            "job_title": "Senior Full-Stack Engineer",
            "phone": "+1 (555) 012-3844",
            "avatar_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150"
        },
        {
            "email": "priya@worksphere.io",
            "username": "priya_ui",
            "password": "Dev@123",
            "full_name": "Priya Sharma",
            "role_id": role_map[RoleEnum.EMPLOYEE.value].id,
            "department": "Product Experience Design",
            "job_title": "Lead UI/UX Designer",
            "phone": "+1 (555) 018-7731",
            "avatar_url": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150"
        },
        {
            "email": "david@worksphere.io",
            "username": "david_qa",
            "password": "Dev@123",
            "full_name": "David Kim",
            "role_id": role_map[RoleEnum.EMPLOYEE.value].id,
            "department": "Quality Assurance",
            "job_title": "QA Automation Engineer",
            "phone": "+1 (555) 016-5519",
            "avatar_url": "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150"
        }
    ]

    user_map = {}
    for u in users_data:
        new_user = User(
            email=u["email"],
            username=u["username"],
            hashed_password=get_password_hash(u["password"]),
            full_name=u["full_name"],
            role_id=u["role_id"],
            department=u["department"],
            job_title=u["job_title"],
            phone=u["phone"],
            avatar_url=u["avatar_url"],
            is_active=True
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        user_map[u["username"]] = new_user

    # 3. Seed Projects
    today = date.today()
    projects_data = [
        {
            "name": "Enterprise Cloud Migration",
            "key": "ECM-01",
            "description": "Multi-region migration of on-premises microservices to cloud container infrastructure with zero downtime.",
            "status": ProjectStatus.ACTIVE.value,
            "priority": ProjectPriority.HIGH.value,
            "start_date": today - timedelta(days=20),
            "end_date": today + timedelta(days=45),
            "manager_id": user_map["marcus_pm"].id,
            "budget": 125000.0,
            "members": [
                (user_map["alex_dev"].id, "developer"),
                (user_map["david_qa"].id, "qa"),
                (user_map["priya_ui"].id, "designer")
            ]
        },
        {
            "name": "WorkSphere Mobile App v2",
            "key": "WMA-02",
            "description": "Next-generation native iOS and Android application with offline task sync, biometric auth, and push notifications.",
            "status": ProjectStatus.ACTIVE.value,
            "priority": ProjectPriority.CRITICAL.value,
            "start_date": today - timedelta(days=30),
            "end_date": today + timedelta(days=20),
            "manager_id": user_map["sarah_pm"].id,
            "budget": 85000.0,
            "members": [
                (user_map["alex_dev"].id, "lead"),
                (user_map["priya_ui"].id, "designer"),
                (user_map["david_qa"].id, "qa")
            ]
        },
        {
            "name": "Data Intelligence Pipeline",
            "key": "DIP-03",
            "description": "Streaming analytics pipeline processing high-throughput event logs for real-time customer behavior forecasting.",
            "status": ProjectStatus.PLANNING.value,
            "priority": ProjectPriority.MEDIUM.value,
            "start_date": today + timedelta(days=5),
            "end_date": today + timedelta(days=90),
            "manager_id": user_map["marcus_pm"].id,
            "budget": 95000.0,
            "members": [
                (user_map["alex_dev"].id, "developer"),
                (user_map["david_qa"].id, "qa")
            ]
        },
        {
            "name": "Customer Support Automation",
            "key": "CSA-04",
            "description": "AI-powered tiered ticket triage and automated resolution portal for enterprise SLAs.",
            "status": ProjectStatus.COMPLETED.value,
            "priority": ProjectPriority.MEDIUM.value,
            "start_date": today - timedelta(days=90),
            "end_date": today - timedelta(days=10),
            "manager_id": user_map["sarah_pm"].id,
            "budget": 48000.0,
            "members": [
                (user_map["alex_dev"].id, "developer"),
                (user_map["priya_ui"].id, "designer")
            ]
        }
    ]

    project_map = {}
    for p in projects_data:
        new_proj = Project(
            name=p["name"],
            key=p["key"],
            description=p["description"],
            status=p["status"],
            priority=p["priority"],
            start_date=p["start_date"],
            end_date=p["end_date"],
            manager_id=p["manager_id"],
            budget=p["budget"]
        )
        db.add(new_proj)
        db.commit()
        db.refresh(new_proj)
        project_map[p["key"]] = new_proj

        # Add project members
        for user_id, role_in_proj in p["members"]:
            member = ProjectMember(
                project_id=new_proj.id,
                user_id=user_id,
                project_role=role_in_proj
            )
            db.add(member)
        db.commit()

    # 4. Seed Tasks
    tasks_data = [
        # ECM-01 Tasks
        {
            "project_id": project_map["ECM-01"].id,
            "title": "Architect VPC peering and network security groups",
            "description": "Define Terraform configuration for multi-region VPC routing tables, subnets, and zero-trust firewall rules.",
            "status": TaskStatus.COMPLETED.value,
            "priority": TaskPriority.CRITICAL.value,
            "due_date": today - timedelta(days=10),
            "estimated_hours": 18.0,
            "actual_hours": 16.5,
            "creator_id": user_map["marcus_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 1.0
        },
        {
            "project_id": project_map["ECM-01"].id,
            "title": "Migrate relational PostgreSQL clusters to Amazon Aurora",
            "description": "Execute DMS replication task with CDC validation for zero data loss cutover.",
            "status": TaskStatus.IN_PROGRESS.value,
            "priority": TaskPriority.HIGH.value,
            "due_date": today + timedelta(days=3),
            "estimated_hours": 24.0,
            "actual_hours": 12.0,
            "creator_id": user_map["marcus_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 2.0
        },
        {
            "project_id": project_map["ECM-01"].id,
            "title": "Automated stress and load testing with k6",
            "description": "Run 20k concurrent requests benchmark simulating peak traffic bursts to verify auto-scaling policies.",
            "status": TaskStatus.REVIEW.value,
            "priority": TaskPriority.HIGH.value,
            "due_date": today + timedelta(days=7),
            "estimated_hours": 16.0,
            "actual_hours": 14.0,
            "creator_id": user_map["marcus_pm"].id,
            "assignee_id": user_map["david_qa"].id,
            "order_index": 3.0
        },
        {
            "project_id": project_map["ECM-01"].id,
            "title": "Setup Datadog APM alerts & synthetic monitoring",
            "description": "Configure latency p99 alert thresholds, error budget burnout alerts, and PagerDuty integration.",
            "status": TaskStatus.TODO.value,
            "priority": TaskPriority.MEDIUM.value,
            "due_date": today + timedelta(days=14),
            "estimated_hours": 10.0,
            "actual_hours": 0.0,
            "creator_id": user_map["marcus_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 4.0
        },

        # WMA-02 Tasks
        {
            "project_id": project_map["WMA-02"].id,
            "title": "Design comprehensive Figma token system & dark theme",
            "description": "Establish typography scale, radius, elevation shadows, and high-contrast color tokens.",
            "status": TaskStatus.COMPLETED.value,
            "priority": TaskPriority.HIGH.value,
            "due_date": today - timedelta(days=5),
            "estimated_hours": 20.0,
            "actual_hours": 22.0,
            "creator_id": user_map["sarah_pm"].id,
            "assignee_id": user_map["priya_ui"].id,
            "order_index": 1.0
        },
        {
            "project_id": project_map["WMA-02"].id,
            "title": "Implement biometric FaceID / TouchID authentication",
            "description": "Integrate secure enclave biometric prompt on both iOS and Android with fallback PIN.",
            "status": TaskStatus.IN_PROGRESS.value,
            "priority": TaskPriority.CRITICAL.value,
            "due_date": today + timedelta(days=2),
            "estimated_hours": 15.0,
            "actual_hours": 8.0,
            "creator_id": user_map["sarah_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 2.0
        },
        {
            "project_id": project_map["WMA-02"].id,
            "title": "Build offline SQLite replication cache & sync queue",
            "description": "Enable optimistic updates with conflict resolution when network reconnects.",
            "status": TaskStatus.TODO.value,
            "priority": TaskPriority.HIGH.value,
            "due_date": today + timedelta(days=12),
            "estimated_hours": 28.0,
            "actual_hours": 0.0,
            "creator_id": user_map["sarah_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 3.0
        },
        {
            "project_id": project_map["WMA-02"].id,
            "title": "Run regression test suite on iOS 17 and Android 14",
            "description": "Verify push notification delivery in background, app lifecycle, and deep linking.",
            "status": TaskStatus.TODO.value,
            "priority": TaskPriority.MEDIUM.value,
            "due_date": today + timedelta(days=18),
            "estimated_hours": 18.0,
            "actual_hours": 0.0,
            "creator_id": user_map["sarah_pm"].id,
            "assignee_id": user_map["david_qa"].id,
            "order_index": 4.0
        },

        # DIP-03 Tasks
        {
            "project_id": project_map["DIP-03"].id,
            "title": "Draft event schema registry & Avro specifications",
            "description": "Document event schemas for user interaction events, audit trails, and payment gateways.",
            "status": TaskStatus.TODO.value,
            "priority": TaskPriority.MEDIUM.value,
            "due_date": today + timedelta(days=25),
            "estimated_hours": 12.0,
            "actual_hours": 0.0,
            "creator_id": user_map["marcus_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 1.0
        },

        # CSA-04 Tasks (Completed)
        {
            "project_id": project_map["CSA-04"].id,
            "title": "Develop NLP classification webhook for inbound tickets",
            "description": "Categorize tickets by urgency and department with 94%+ F1 score.",
            "status": TaskStatus.COMPLETED.value,
            "priority": TaskPriority.HIGH.value,
            "due_date": today - timedelta(days=15),
            "estimated_hours": 30.0,
            "actual_hours": 28.0,
            "creator_id": user_map["sarah_pm"].id,
            "assignee_id": user_map["alex_dev"].id,
            "order_index": 1.0
        }
    ]

    task_objects = []
    for t in tasks_data:
        task = Task(**t)
        db.add(task)
        db.commit()
        db.refresh(task)
        task_objects.append(task)

    # 5. Seed Task Comments
    comments_data = [
        {
            "task_id": task_objects[1].id,  # Migrate relational PostgreSQL clusters
            "author_id": user_map["alex_dev"].id,
            "content": "Initial DMS replication pipeline is sync'd. Running validation queries on the replica right now."
        },
        {
            "task_id": task_objects[1].id,
            "author_id": user_map["marcus_pm"].id,
            "content": "Outstanding work! Let me know when the latency delta drops below 50ms so we can schedule maintenance window."
        },
        {
            "task_id": task_objects[5].id,  # Biometric FaceID auth
            "author_id": user_map["priya_ui"].id,
            "content": "Added the updated iOS modal prompt designs and fallback illustration assets in Figma."
        },
        {
            "task_id": task_objects[5].id,
            "author_id": user_map["alex_dev"].id,
            "content": "Reviewed the mockups. Looks super clean! Integrating the biometric prompt today."
        }
    ]

    for c in comments_data:
        cmt = TaskComment(**c)
        db.add(cmt)
    db.commit()

    # 6. Seed Notifications
    notifications_data = [
        {
            "user_id": user_map["alex_dev"].id,
            "title": "New High Priority Task Assigned",
            "message": "Marcus Sterling assigned you to 'Migrate relational PostgreSQL clusters to Amazon Aurora'.",
            "type": NotificationType.TASK_ASSIGNED.value,
            "link_url": f"/tasks",
            "is_read": False
        },
        {
            "user_id": user_map["alex_dev"].id,
            "title": "Comment on Task",
            "message": "Priya Sharma commented on 'Implement biometric FaceID / TouchID authentication'.",
            "type": NotificationType.COMMENT_ADDED.value,
            "link_url": f"/tasks",
            "is_read": False
        },
        {
            "user_id": user_map["priya_ui"].id,
            "title": "Design Task Approved",
            "message": "Sarah Chen approved 'Design comprehensive Figma token system & dark theme'.",
            "type": NotificationType.STATUS_CHANGED.value,
            "link_url": f"/projects/{project_map['WMA-02'].id}",
            "is_read": True
        },
        {
            "user_id": user_map["admin"].id,
            "title": "Project Milestone Reached",
            "message": "Project 'Customer Support Automation' has been marked as Completed.",
            "type": NotificationType.PROJECT_UPDATED.value,
            "link_url": f"/projects/{project_map['CSA-04'].id}",
            "is_read": False
        }
    ]

    for n in notifications_data:
        notif = Notification(**n)
        db.add(notif)
    db.commit()

    # 7. Seed Activity Logs
    activity_data = [
        {
            "project_id": project_map["ECM-01"].id,
            "task_id": task_objects[0].id,
            "user_id": user_map["alex_dev"].id,
            "action_type": ActionType.STATUS_CHANGE.value,
            "details": "Completed task: 'Architect VPC peering and network security groups'."
        },
        {
            "project_id": project_map["ECM-01"].id,
            "task_id": task_objects[1].id,
            "user_id": user_map["marcus_pm"].id,
            "action_type": ActionType.ASSIGNED.value,
            "details": "Assigned task 'Migrate relational PostgreSQL clusters' to Alex Rivera."
        },
        {
            "project_id": project_map["WMA-02"].id,
            "task_id": task_objects[4].id,
            "user_id": user_map["priya_ui"].id,
            "action_type": ActionType.STATUS_CHANGE.value,
            "details": "Completed task: 'Design comprehensive Figma token system & dark theme'."
        },
        {
            "project_id": project_map["WMA-02"].id,
            "task_id": task_objects[5].id,
            "user_id": user_map["alex_dev"].id,
            "action_type": ActionType.STATUS_CHANGE.value,
            "details": "Moved 'Implement biometric FaceID / TouchID authentication' to In Progress."
        },
        {
            "project_id": project_map["CSA-04"].id,
            "task_id": None,
            "user_id": user_map["sarah_pm"].id,
            "action_type": ActionType.STATUS_CHANGE.value,
            "details": "Marked project 'Customer Support Automation' as Completed."
        }
    ]

    for a in activity_data:
        act = ActivityLog(**a)
        db.add(act)
    db.commit()
