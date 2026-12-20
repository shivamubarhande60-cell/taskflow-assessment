# TaskFlow — Task & Team Collaboration Management Web Application

A full-stack project and task management web application built for the DevTech IT Solution Ability Assessment Task. It supports role-based access control (**Administrator**, **Manager**, **Team Member**), project and task CRUD operations, member assignment, search/filtering/sorting/pagination, and a role-scoped dashboard.

**GitHub repository:** [shivamubarhande60-cell/taskflow-assessment](https://github.com/shivamubarhande60-cell/taskflow-assessment)

## Submission Guide

| Deliverable | Location / status |
|---|---|
| Requirements and user roles | [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) |
| Sitemap, user flow, and wireframes | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Frontend and backend source | [`frontend/`](frontend) and [`backend/`](backend) |
| REST API documentation | [docs/API.md](docs/API.md) |
| Database schema, relationships, and ER diagram | [docs/DATABASE.md](docs/DATABASE.md), `backend/src/db/schema.sql` |
| Setup and seed scripts | `package.json`, `backend/src/db/migrate.js`, `backend/src/db/seed.js` |
| Test cases and results | [docs/TEST_CASES.md](docs/TEST_CASES.md) |
| Key screenshots | [`docs/screenshots/`](docs/screenshots) |
| Explanation video | Use [docs/EXPLANATION_VIDEO_SCRIPT.md](docs/EXPLANATION_VIDEO_SCRIPT.md) to record a 5–10 minute video and upload it to a shareable hosting service. No hosted video link is included yet. |
| Working application URL | Not deployed; use the local run instructions below. |

---

## Tech Stack

- **Frontend**: React 18, React Router v6, Vite, Lucide Icons, modular CSS
- **Backend**: Node.js (22.13 or newer), Express 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `dotenv`
- **Database**: SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) with foreign keys & indexes
- **Testing**: Node.js built-in test runner (`node --test`)

---

## Project Structure

```
├── backend/
│   ├── .env.example
│   ├── src/
│   │   ├── config/env.js
│   │   ├── db/ (connection.js, schema.sql, migrate.js, seed.js)
│   │   ├── middleware/ (auth.js, errorHandler.js)
│   │   ├── routes/ (auth.js, users.js, projects.js, tasks.js, dashboard.js)
│   │   ├── utils/validate.js
│   │   ├── app.js
│   │   └── server.js
│   └── tests/ (api.test.js, security.test.js)
├── frontend/
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js
│       ├── components/ (Layout, Modal, Pagination, StatusBadge, Alert, EmptyState, LoadingState)
│       ├── context/AuthContext.jsx
│       ├── hooks/useDebouncedValue.js
│       ├── pages/ (Login, Register, Dashboard, Projects, ProjectDetail, Tasks, Team)
│       └── styles/ (tokens.css, global.css, components.css)
└── docs/
    ├── screenshots/        (12 screenshots, desktop / tablet / mobile)
    ├── REQUIREMENTS.md
    ├── ARCHITECTURE.md
    ├── DATABASE.md
    ├── API.md
    └── TEST_CASES.md
```

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js 22.13 or newer** (uses the built-in `node:sqlite` module; no native add-ons to compile)
- **npm v10+**

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and update `JWT_SECRET`:
```env
PORT=5001
NODE_ENV=development
JWT_SECRET=replace-with-a-long-random-secret-key
JWT_EXPIRES_IN=7d
DB_PATH=./data/app.db
CLIENT_ORIGIN=http://localhost:5173
LOGIN_MAX_ATTEMPTS=10
# Optional: set long random codes to enable Manager/Admin registration from the sign-up page.
MANAGER_SIGNUP_CODE=
ADMIN_SIGNUP_CODE=
```

The sign-up page defaults to Team Member. Manager/Admin registration requires the corresponding invitation code configured in `backend/.env`; keep those codes private. Admins can also create accounts directly from the Team page.

### 3. Initialize & Seed the Database
```bash
npm run db:seed
```

### 4. Start Backend & Frontend
Run in two terminals:
```bash
# Terminal 1 (API server on http://localhost:5001)
npm run dev:backend

# Terminal 2 (Vite dev server on http://localhost:5173)
npm run dev:frontend
```

### 5. Run Automated Tests
```bash
npm test
```
19 API tests run against an in-memory database, so they never touch your local demo data.

### 6. Run as one service (production-style)
```bash
npm run build                       # builds the React app into frontend/dist
cd backend && NODE_ENV=production node src/server.js
```
With `NODE_ENV=production` the Express server also serves the built frontend, so the whole app is available at `http://localhost:5001`.

---

## Demo Accounts (Local Seed Data)

All seeded local accounts use password `DemoPass123!` (configurable via `DEMO_USER_PASSWORD` when running `npm run db:seed`):

| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Administrator** | `admin@taskflow.local` | Full access including user role management |
| **Manager** | `manager@taskflow.local` | Create/manage projects, assign tasks, manage project members |
| **Team Member** | `rohan@taskflow.local` | View assigned projects/tasks and update own task status |

---

## Known Limitations

- Uses local SQLite storage (`./data/app.db`) for zero-config reproducibility; switching to PostgreSQL for multi-instance production hosting would require replacing `node:sqlite` queries with a Postgres client.
- No real-time WebSocket push notifications; updates reflect immediately on user action or page refresh.
- The login rate limiter keeps its counters in memory, so it resets on restart and is per server instance.
- Managers can view every project (so they can coordinate), but can only change tasks and members in projects they own or belong to.
- Authentication uses a JWT kept in `localStorage`; an httpOnly cookie would be safer for a production system.
- Tests cover the API only; there are no automated browser (UI) tests. UI journeys were checked by hand (see `docs/TEST_CASES.md`).

## Screenshots

All screenshots are in [`docs/screenshots/`](docs/screenshots): login, register, admin and member dashboards, projects, project detail, tasks, task-form validation, team management, plus mobile and tablet views.

---

## AI Assistance Disclosure

AI coding assistance was used for portions of the application implementation, tests, and documentation. The submitter should review and understand the submitted code and be prepared to explain its design and behavior. Dependencies are listed in the package manifests; demo accounts and sample data are local-only. No real user credentials or production secrets should be committed.

Third-party packages are declared in the root, backend, and frontend package manifests (including React, Express, SQLite support from Node.js, and Lucide icons). Demo records are generated by the project's seed script; no external dataset is included.
