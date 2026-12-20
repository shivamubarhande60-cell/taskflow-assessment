# TaskFlow Explanation Video Script

**Target length:** 6–8 minutes
**Recording checklist:** Share the application and code/docs as needed; use seeded demo data only; do not show `.env`, invitation codes, or private credentials. Show the sign-in page and then sign in with a local demo account. Upload the finished video to a service that provides a shareable link, then add that link to the submission.

## 0:00–0:40 — Introduction

“Hello, this is my TaskFlow task and team collaboration application, developed for the DevTech IT Solution ability assessment. It gives administrators, managers, and team members a single place to coordinate projects, assign work, and track progress. I’ll cover the user experience, architecture, data model, security, testing, and how to run it locally.”

## 0:40–1:25 — Roles and user journey

“There are three roles. Administrators manage users and have workspace-wide project and task permissions. Managers can organize projects and tasks for projects they own or belong to. Team members work with their assigned tasks and can update their task status.

“The main user journey begins at sign-in or registration, then continues to the role-scoped dashboard. From there, users can open Projects, Tasks, or Team according to their permissions. Public registration defaults to Team Member. Manager and Admin registration requires a matching invitation code configured by the workspace owner; alternatively, an Admin can create accounts from the Team page.”

## 1:25–2:25 — Frontend walkthrough

“The frontend uses React, React Router, Vite, and reusable components. The protected application layout provides navigation, account information, and sign-out. The dashboard summarizes total projects, open tasks, in-progress tasks, completed tasks, and recent work.

“The Projects screen supports searching, filtering, sorting, and pagination. A project detail screen shows its tasks and members. The Tasks screen supports task search and filters, and authorized users can create, edit, assign, and update tasks. Forms provide client-side validation, and the interface includes loading, empty, success, and error states.

“The responsive layout adapts navigation and data presentation for desktop, tablet, and mobile. The screenshots in `docs/screenshots` show representative pages and viewport sizes.”

## 2:25–3:20 — Backend and API

“The backend is a Node.js and Express REST API. Authentication endpoints support registration, login, and the current-user session. User, project, and task routes provide the operations needed by the interface. Protected requests use JSON Web Tokens, and the server checks permissions rather than relying on frontend visibility alone.

“For example, a team member cannot create a project or edit another person’s task. A manager can modify tasks only in a project they own or belong to. An administrator can manage roles and create accounts. The API validates request data and returns meaningful HTTP status codes for invalid input, unauthenticated access, forbidden actions, and missing records.”

## 3:20–4:10 — Data model and configuration

“The app uses SQLite through Node’s built-in `node:sqlite` module. The relational model includes users, projects, project members, and tasks. Tasks reference their project, assignee, and creator; project membership is represented by a join table. The schema defines primary keys, foreign keys, checks, and indexes.

“The backend reads configuration from `backend/.env`. The JWT secret and optional role invitation codes belong there and are excluded from Git. The repository includes `.env.example` with the required settings. Local seed accounts are for demonstration only; their shared demo password must not be reused in production.”

## 4:10–5:10 — Testing and security

“The automated test suite runs with Node’s built-in test runner against an in-memory SQLite database. The latest verified run has 19 passing API tests. They cover authentication, validation, role permissions, project and task behavior, missing records, malformed JSON, search and pagination, account creation, invitation-code checks, and login rate limiting.

“The documentation also records manual browser checks and known limitations. There are currently no automated browser tests or load tests. Passwords are hashed with bcryptjs, SQL statements are parameterized, protected routes enforce server-side authorization, and error responses avoid returning stack traces.”

## 5:10–6:05 — Run instructions and limitations

“To run the application, use Node.js 22.13 or newer. From the repository root, install dependencies with `npm run install:all`, create `backend/.env` from `.env.example`, and set a long random JWT secret. Then run `npm run db:seed`. Start the backend and frontend in separate terminals with `npm run dev:backend` and `npm run dev:frontend`, and open `http://localhost:5173`. Run `npm test` to execute the API suite.

“The application is provided with local run instructions and is not currently deployed to a public hosting environment. Other limitations, including local SQLite storage, in-memory login-rate-limit counters, and the absence of real-time updates, are documented in the README.”

## 6:05–6:25 — Closing

“The repository includes the source code, API and database documentation, migration and seed scripts, test cases, screenshots, and setup instructions. AI assistance was used for parts of the implementation, tests, and documentation, as disclosed in the README. Thank you for reviewing TaskFlow.”
