# REST API Documentation

Base URL: `http://localhost:5001/api`

All protected routes require `Authorization: Bearer <token>`.

## Health
- `GET /health` — Returns `{ status: "ok", timestamp }`.

## Authentication (`/auth`)
- `POST /auth/register` — Register a user (`name`, `email`, `password`, optional `role` and `inviteCode`). `member` is the default; `manager` and `admin` require the matching `MANAGER_SIGNUP_CODE` or `ADMIN_SIGNUP_CODE` configured in the backend environment. Returns `201` with `{ token, user }`; elevated registration without a valid configured code returns `403`.
- `POST /auth/login` — Authenticate with `email` and `password`. Returns `200` with `{ token, user }`. After `LOGIN_MAX_ATTEMPTS` failed attempts from one IP in 15 minutes it returns `429` with a `Retry-After` header.
- `GET /auth/me` *(Protected)* — Returns `{ user }` for the current token.

## Users (`/users`)
- `POST /users` *(Admin only)* — Create an account with `name`, `email`, `password`, and `role` (`admin`, `manager`, or `member`). Returns `201` with `{ user }`; the user can sign in with the supplied credentials.
- `GET /users` *(Protected)* — List workspace users (`id`, `name`, `email`, `role`, `created_at`).
- `GET /users/:id` *(Protected)* — Get one user.
- `PATCH /users/me` *(Protected)* — Change your own display name (`{ name }`).
- `PATCH /users/:id/role` *(Admin only)* — Update a user's role (`admin`, `manager`, `member`). The last remaining admin cannot be demoted.
- `DELETE /users/:id` *(Admin only)* — Remove a user. Returns `409` if the user still owns projects or created tasks, and `400` if you try to delete yourself.

## Dashboard (`/dashboard`)
- `GET /dashboard/stats` *(Protected)* — Returns role-scoped `counts` (`totalProjects`, `activeProjects`, `completedProjects`, `totalTasks`, `openTasks`, `inProgressTasks`, `completedTasks`, `overdueTasks`) and `recentTasks`.

## Projects (`/projects`)
- `GET /projects` *(Protected)* — List projects with `search`, `status`, `sort`, `order`, `page`, `limit`.
- `GET /projects/:id` *(Protected)* — Get project details and `members`.
- `POST /projects` *(Admin, Manager)* — Create a project (`name`, `description`, `status`).
- `PATCH /projects/:id` *(Admin or Project Owner)* — Update project details.
- `DELETE /projects/:id` *(Admin or Project Owner)* — Delete project and its tasks.
- `POST /projects/:id/members` *(Admin or Project Owner)* — Add member (`{ userId }`).
- `DELETE /projects/:id/members/:userId` *(Admin or Project Owner)* — Remove member.

## Tasks (`/tasks`)
- `GET /tasks` *(Protected)* — List tasks with `search`, `status`, `priority`, `projectId`, `assigneeId`, `sort`, `order`, `page`, `limit`.
- `GET /tasks/:id` *(Protected)* — Get single task details.
- `POST /tasks` *(Admin, or Manager of that project)* — Create task (`project_id`, `title`, `description`, `status`, `priority`, `assignee_id`, `due_date`).
- `PATCH /tasks/:id` *(Admin or Manager of the task's project: all fields; Member: `status` only on tasks assigned to them)* — Update task.
- `DELETE /tasks/:id` *(Admin or Manager of the task's project)* — Delete task.

A manager counts as "of the project" when they own it or have been added as a member. Managers can read every project, but cannot change tasks in projects they are not part of.

## Standard Error Responses
- `400 Bad Request`: Validation error with `{ error, details }`.
- `401 Unauthorized`: Missing, invalid, or expired JWT.
- `403 Forbidden`: Insufficient role permissions.
- `404 Not Found`: Resource does not exist.
- `409 Conflict`: Duplicate email on registration, or deleting a user who still owns data.
- `429 Too Many Requests`: Too many failed logins.

A request body that is not valid JSON returns `400` with `{ error: "Request body is not valid JSON." }`. Unexpected server errors return a generic `500` message and never expose stack traces.
