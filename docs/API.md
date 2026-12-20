# REST API Documentation

Base URL: `http://localhost:5001/api`

All protected routes require `Authorization: Bearer <token>`.

## Health
- `GET /health` — Returns `{ status: "ok", timestamp }`.

## Authentication (`/auth`)
- `POST /auth/register` — Register a new user (`name`, `email`, `password`). Always assigns `member` role. Returns `201` with `{ token, user }`.
- `POST /auth/login` — Authenticate with `email` and `password`. Returns `200` with `{ token, user }`.
- `GET /auth/me` *(Protected)* — Returns `{ user }` for the current token.

## Users (`/users`)
- `GET /users` *(Protected)* — List workspace users (`id`, `name`, `email`, `role`, `created_at`).
- `PATCH /users/:id/role` *(Admin only)* — Update a user's role (`admin`, `manager`, `member`).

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
- `POST /tasks` *(Admin, Manager)* — Create task (`project_id`, `title`, `description`, `status`, `priority`, `assignee_id`, `due_date`).
- `PATCH /tasks/:id` *(Admin/Manager: all fields; Member: `status` only on assigned tasks)* — Update task.
- `DELETE /tasks/:id` *(Admin, Manager)* — Delete task.

## Standard Error Responses
- `400 Bad Request`: Validation error with `{ error, details }`.
- `401 Unauthorized`: Missing, invalid, or expired JWT.
- `403 Forbidden`: Insufficient role permissions.
- `404 Not Found`: Resource does not exist.
- `409 Conflict`: Duplicate email on registration.
