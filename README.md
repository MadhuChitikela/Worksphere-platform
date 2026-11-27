# WorkSphere – Enterprise Project & Team Management Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.111.0-009688.svg?style=flat&logo=FastAPI&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB.svg?style=flat&logo=React&logoColor=black)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791.svg?style=flat&logo=PostgreSQL&logoColor=white)](https://www.postgresql.org/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4.3-38B2AC.svg?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg?style=flat&logo=Docker&logoColor=white)](https://www.docker.com/)

**WorkSphere** is a production-style, multi-role project and team management SaaS application designed for modern engineering organizations. It empowers teams to orchestrate projects, manage multi-stage task lifecycles with an interactive Kanban board, track individual workloads, collaborate through task comments and real-time notifications, and monitor organization-wide velocity via interactive analytics dashboards.

---

## Key Features & Highlights

- **Role-Based Access Control (RBAC)**: Strict permission boundaries enforced on both backend API and frontend routing across 3 primary roles: `Admin`, `Project Manager`, and `Employee`.
- **Interactive Kanban Board**: Move tasks across 4 workflow stages (`To Do`, `In Progress`, `Review`, `Completed`) with instant database persistence.
- **Project Portfolio Management**: Create and track multi-phase projects with timeline dates, budgets, assigned project managers, and member rosters.
- **Executive Analytics & KPI Dashboard**: Built with Recharts—visualizing project status breakdowns, priority distributions, and individual contributor velocity.
- **Task Lifecycle & Discussion**: Create, assign, prioritize (`Low`, `Medium`, `High`, `Critical`), track estimated vs actual hours, and participate in discussion threads.
- **In-App Notification Center**: Instant alerts for task assignments, status transitions, deadlines, and project announcements.
- **Enterprise Team Directory**: Searchable organizational member directory with department filters, job titles, and contact information.
- **Security First**: Bcrypt salted password hashing, JWT bearer token authentication, CORS configuration, and Pydantic v2 input validation.

---

## Technology Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Axios, Recharts, Lucide Icons |
| **Backend** | Python 3.10+, FastAPI, SQLAlchemy 2.0 ORM, Pydantic v2, PyJWT, Passlib (Bcrypt) |
| **Database** | PostgreSQL 15 (with transparent SQLite local fallback option) |
| **DevOps & Containers** | Docker, Docker Compose, Nginx multi-stage build |

---

## Quick Start with Docker (Recommended)

To spin up the entire WorkSphere stack (PostgreSQL + FastAPI Backend + React Nginx Frontend) with one command:

```bash
# 1. Clone repository
git clone https://github.com/your-username/worksphere.git
cd worksphere

# 2. Build and launch all containers
docker-compose up --build -d

# 3. Access applications:
# Frontend Application:  http://localhost:3000
# Backend REST API:      http://localhost:8000
# Swagger API Docs:      http://localhost:8000/api/v1/docs
```

---

## Local Development Setup

### 1. Prerequisites

- Python 3.10 or higher
- Node.js 18+ and npm
- PostgreSQL (or use the automatic built-in SQLite development fallback)

### 2. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv

# Windows PowerShell:
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env

# Run FastAPI development server with auto-reload
uvicorn app.main:app --reload --port 8000
```

> **Note on Initial Data:** On startup, the backend automatically seeds initial roles, demo projects, tasks, comments, and users if the database is empty!

### 3. Frontend Setup

```bash
cd frontend

# Install node dependencies
npm install

# Start Vite development server
npm run dev
```

The frontend will be available at: **`http://localhost:5173`**.

---

## Default Demo Credentials

You can log in instantly using the demo credentials below or by clicking the one-click quick login buttons on the login page:

| Role | Email | Password | Full Name | Capabilities |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin@worksphere.io` | `Admin@123` | Eleanor Vance | Full organization management, user administration, project CRUD, role assignments. |
| **Project Manager** | `pm@worksphere.io` | `Manager@123` | Marcus Sterling | Create and edit assigned projects, add tasks, assign team members, view project metrics. |
| **Employee** | `dev@worksphere.io` | `Dev@123` | Alex Rivera | View assigned tasks, move task statuses, post comments, track personal workload. |

---

## Normalized Database Schema

```mermaid
erDiagram
    ROLES ||--o{ USERS : "assigned to"
    USERS ||--o{ PROJECTS : "manages"
    USERS ||--o{ PROJECT_MEMBERS : "member of"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "assigned to"
    TASKS ||--o{ TASK_COMMENTS : "has"
    USERS ||--o{ TASK_COMMENTS : "authors"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ ACTIVITY_LOGS : "triggers"

    ROLES {
        int id PK
        string name UK "admin | project_manager | employee"
        string description
    }

    USERS {
        int id PK
        string email UK
        string username UK
        string hashed_password
        string full_name
        int role_id FK
        string department
        string job_title
        boolean is_active
        datetime created_at
    }

    PROJECTS {
        int id PK
        string name
        string key UK "e.g. ECM-01"
        text description
        string status "planning | active | on_hold | completed"
        string priority "low | medium | high | critical"
        date start_date
        date end_date
        int manager_id FK
        float budget
    }

    PROJECT_MEMBERS {
        int id PK
        int project_id FK
        int user_id FK
        string project_role
        datetime joined_at
    }

    TASKS {
        int id PK
        int project_id FK
        string title
        text description
        string status "todo | in_progress | review | completed"
        string priority "low | medium | high | critical"
        date due_date
        float estimated_hours
        float actual_hours
        int assignee_id FK
        float order_index
    }

    TASK_COMMENTS {
        int id PK
        int task_id FK
        int author_id FK
        text content
        datetime created_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        string title
        string message
        string type
        boolean is_read
        datetime created_at
    }

    ACTIVITY_LOGS {
        int id PK
        int project_id FK
        int task_id FK
        int user_id FK
        string action_type
        text details
        datetime created_at
    }
```

---

## REST API Documentation

FastAPI automatically generates interactive OpenAPI documentation:

- **Swagger UI**: [`http://localhost:8000/api/v1/docs`](http://localhost:8000/api/v1/docs)
- **ReDoc**: [`http://localhost:8000/api/v1/redoc`](http://localhost:8000/api/v1/redoc)

### Primary API Endpoints

- **Authentication (`/api/v1/auth`)**
  - `POST /register`: Register user account
  - `POST /login`: Authenticate and obtain JWT bearer token
  - `GET /me`: Retrieve authenticated user profile
  - `PUT /profile`: Update user profile details
  - `PUT /password`: Update account password
- **Projects (`/api/v1/projects`)**
  - `GET /`: List projects with progress metrics
  - `POST /`: Create project (Admin & PM)
  - `GET /{id}`: Retrieve project detail with members, tasks, and audit logs
  - `PUT /{id}`: Update project details
  - `DELETE /{id}`: Remove project
  - `POST /{id}/members`: Assign team member to project
  - `DELETE /{id}/members/{user_id}`: Remove team member
- **Tasks & Kanban (`/api/v1/tasks`)**
  - `GET /`: Filter tasks by project, status, priority, or assignee
  - `GET /my-tasks`: Retrieve tasks assigned to current user
  - `POST /`: Create new task
  - `GET /{id}`: Get task details with comments
  - `PUT /{id}`: Update task properties
  - `PATCH /{id}/status`: Move task between Kanban columns
  - `POST /reorder`: Batch reorder tasks for Kanban positioning
  - `DELETE /{id}`: Delete task
- **Comments (`/api/v1/comments`)**
  - `GET /task/{task_id}`: List task comments
  - `POST /task/{task_id}`: Add new comment
  - `DELETE /{comment_id}`: Remove comment
- **Team Directory (`/api/v1/users`)**
  - `GET /`: Searchable directory of organization users
  - `POST /`: Create user account (Admin only)
  - `PUT /{id}`: Update user role or account status (Admin only)
  - `DELETE /{id}`: Delete user account (Admin only)
- **Analytics (`/api/v1/analytics`)**
  - `GET /dashboard`: High-level metrics, completion rates, workload distribution, and upcoming deadlines.

---

## Running Backend Automated Tests

WorkSphere includes a complete Pytest suite testing authentication, RBAC boundaries, project workflows, task lifecycles, and comments:

```bash
cd backend
pytest tests -v
```

Output:
```text
tests/test_auth.py::test_register_new_user PASSED
tests/test_auth.py::test_login_success PASSED
tests/test_auth.py::test_login_invalid_password PASSED
tests/test_auth.py::test_get_current_user_me PASSED
tests/test_projects.py::test_list_projects PASSED
tests/test_projects.py::test_create_project_admin PASSED
tests/test_projects.py::test_get_project_details PASSED
tests/test_rbac.py::test_employee_cannot_create_project PASSED
tests/test_rbac.py::test_pm_can_create_project PASSED
tests/test_rbac.py::test_employee_cannot_access_admin_user_creation PASSED
tests/test_tasks.py::test_list_tasks PASSED
tests/test_tasks.py::test_create_and_update_task_status PASSED
tests/test_tasks.py::test_task_commenting PASSED
================ 13 passed in 1.21s ================
```

---

## GitHub Setup Instructions

```bash
# Initialize git repository
git init

# Add all files
git add .

# Initial commit
git commit -m "feat: initial commit of WorkSphere enterprise platform"

# Link to GitHub remote repository
git remote add origin https://github.com/<your-username>/worksphere.git

# Set main branch and push
git branch -M main
git push -u origin main
```

---

## License

This project is licensed under the MIT License.
