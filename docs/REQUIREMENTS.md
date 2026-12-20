# Requirements Analysis & User Roles

## 1. User Roles & Permissions

| Role | Description | Key Permissions |
| :--- | :--- | :--- |
| **Administrator (`admin`)** | System & workspace owner | Full access: manage user roles, create/edit/delete any project, manage project members, create/edit/assign/delete any task, view organization-wide dashboard. |
| **Manager (`manager`)** | Project lead / coordinator | Create projects, edit/delete projects they own, add/remove members on owned projects, create/edit/assign/delete tasks in projects they own or belong to, view organization-wide dashboard. |
| **Team Member (`member`)** | Individual contributor | View projects they belong to, view tasks in their projects, update the status (`open`, `in_progress`, `completed`) of tasks assigned to them, view personal/scoped dashboard. |

---

## 2. Functional Requirements

1. **Authentication & Session Management**
   - Users can register and log in with email and password. Registration defaults to `member`; `manager` and `admin` self-registration require matching invitation codes configured in the backend environment.
   - Protected routes redirect unauthenticated users to `/login`.
   - JWT tokens are verified on every protected API request.
2. **Role-Based Dashboard**
   - Displays counts for Total Projects, Open Tasks, In-Progress Tasks, and Completed Tasks.
   - Shows recently updated tasks with inline status updates for authorized users.
3. **Project Management**
   - List projects with search, status filtering, sorting, and pagination.
   - View project details, completion progress, team members, and project-scoped tasks.
   - Create, edit, and delete projects (Admin / Project Owner).
   - Add and remove project members (Admin / Project Owner).
4. **Task Management**
   - List tasks with search, project filter, status filter, priority filter, sorting, and pagination.
   - Create, edit, assign, set due date/priority, and delete tasks (Admin, or a Manager who owns or belongs to the project).
   - Update task status inline (Assignee, Manager, or Admin).
5. **Team & Role Administration**
   - View workspace team directory.
   - Create accounts with a selected role, promote or demote user roles, and remove unused accounts (Admin only, with safeguards against demoting the last Admin or deleting yourself).

---

## 3. Non-Functional Requirements

- **Security**: Passwords hashed with `bcryptjs`; secrets and role invitation codes stored in `.env` (excluded from Git); parameterized SQL queries to prevent SQL injection; strict server-side RBAC enforcement; failed-login rate limiting; basic security headers.
- **Validation & Error Handling**: Client-side form validation plus server-side validation returning meaningful HTTP status codes (`400`, `401`, `403`, `404`, `409`).
- **Responsiveness**: Usable across desktop (`> 860px`), tablet, and mobile (`375px+`) viewports with a collapsible navigation drawer.
- **Maintainability**: Modular Express routes, isolated SQLite connection/migration/seed scripts, and reusable React UI components.
