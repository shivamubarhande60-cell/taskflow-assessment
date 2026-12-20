# Database Schema & ER Diagram

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : "owns (owner_id)"
    USERS ||--o{ PROJECT_MEMBERS : "joins"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "assigned to (assignee_id)"
    USERS ||--o{ TASKS : "created by (created_by)"

    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text role "admin | manager | member"
        text created_at
        text updated_at
    }

    PROJECTS {
        int id PK
        text name
        text description
        text status "active | on_hold | completed | archived"
        int owner_id FK
        text created_at
        text updated_at
    }

    PROJECT_MEMBERS {
        int project_id PK,FK
        int user_id PK,FK
        text added_at
    }

    TASKS {
        int id PK
        int project_id FK
        text title
        text description
        text status "open | in_progress | completed"
        text priority "low | medium | high"
        int assignee_id FK
        int created_by FK
        text due_date
        text created_at
        text updated_at
    }
```

## 2. Constraints & Indexes

- **Foreign Keys**: Enforced via `PRAGMA foreign_keys = ON;`.
  - Deleting a project cascades to `project_members` and `tasks`.
  - Deleting a user sets `tasks.assignee_id` to `NULL` (`ON DELETE SET NULL`) and restricts deletion if they own projects or created tasks.
- **Check Constraints**: Validated enums on `users.role`, `projects.status`, `tasks.status`, and `tasks.priority`.
- **Indexes**:
  - `idx_users_email` on `users(email)`
  - `idx_projects_owner` on `projects(owner_id)`
  - `idx_projects_status` on `projects(status)`
  - `idx_project_members_user` on `project_members(user_id)`
  - `idx_tasks_project` on `tasks(project_id)`
  - `idx_tasks_assignee` on `tasks(assignee_id)`
  - `idx_tasks_status` on `tasks(status)`
  - `idx_tasks_priority` on `tasks(priority)`
