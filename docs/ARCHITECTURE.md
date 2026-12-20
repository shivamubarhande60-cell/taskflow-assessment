# Architecture, Sitemap, User Flow & Wireframes

## 1. Technology Stack

- **Frontend**: React 18, React Router v6, Vite, Lucide Icons, modular CSS with CSS custom properties.
- **Backend**: Node.js (v24), Express 4, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`.
- **Database**: SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`) with foreign keys and WAL mode enabled.
- **Testing**: Node.js built-in test runner (`node --test`) + `node:assert/strict`.

---

## 2. Sitemap

```
/
├── /login                  (Public) Sign in screen + demo quick-fill
├── /register               (Public) Create account; elevated roles require an invitation code
├── /dashboard              (Protected) Role-scoped KPI cards & recent tasks
├── /projects               (Protected) Project grid with search, filter, sort, pagination
├── /projects/:id           (Protected) Project overview, tasks table, & member management
├── /tasks                  (Protected) Full task table with search, filters, sort, pagination
└── /team                   (Protected) Team directory, account creation & Admin role management
```

---

## 3. Primary User Flow

```
[Login / Register]
       │
       ▼ (JWT issued & stored)
  [Dashboard] ──► Quick status update on recent tasks
       │
       ├──► [Projects] ──► Create Project (Admin/Manager)
       │         │
       │         └──► [Project Detail] ──► Add/Remove Members & Create Project Tasks
       │
       ├──► [Tasks] ──► Search / Filter / Sort / Paginate / Create / Edit / Delete
       │
       └──► [Team] ──► View directory / Change Roles (Admin)
```

---

## 4. Screen Wireframes (Low-Fidelity)

### Sign-in / Registration (`/login`, `/register`)
```
+-----------------------------------+
| TF TaskFlow                       |
| Sign in to your workspace         |
|                                   |
| Email address  [_______________] |
| Password       [_______________] |
|                 [Sign in]         |
| Need an account? [Create one]     |
+-----------------------------------+

Registration adds name, password confirmation, role selection, and an
invitation-code field for Manager/Admin roles.
```

### Dashboard (`/dashboard`)
```
+------------------+-------------------------------------------------------+
| TF TaskFlow      | Dashboard                        Signed in as Aarav   |
+------------------+-------------------------------------------------------+
| > Dashboard      | Workspace Overview          [View projects] [+ Tasks] |
|   Projects       |                                                       |
|   Tasks          | +------------+ +------------+ +------------+ +-------+|
|   Team           | | Total Proj | | Open Tasks | | InProgress | | Done  ||
|                  | |     3      | |     2      | |     2      | |   2   ||
|                  | +------------+ +------------+ +------------+ +-------+|
|                  |                                                       |
|                  | Recently Updated Tasks                                |
|                  | +---------------------------------------------------+ |
|                  | | Task | Project | Assignee | Priority | Due | Stat | |
|                  | +---------------------------------------------------+ |
|                  | | ...  | ...     | ...      | [High]   | ... | [v]  | |
|                  | +---------------------------------------------------+ |
+------------------+-------------------------------------------------------+
```

### Tasks List (`/tasks`)
```
+--------------------------------------------------------------------------+
| Tasks                                                      [+ New task]  |
+--------------------------------------------------------------------------+
| [Search title/desc...] [Project v] [Status v] [Priority v] [Sort v]      |
+--------------------------------------------------------------------------+
| Title              | Project      | Assignee | Priority | Due    | Stat  |
| Implement invoice  | Customer v2  | Rohan    | High     | Dec 28 | [v]   |
| Audit mobile nav   | Customer v2  | Neha     | Medium   | Dec 30 | [v]   |
+--------------------------------------------------------------------------+
| Page 1 of 1 (6 total)                                  [Previous] [Next] |
+--------------------------------------------------------------------------+
```

### Projects List (`/projects`)
```
+------------------+-------------------------------------------------------+
| TF TaskFlow      | Projects                         [+ New project]      |
+------------------+-------------------------------------------------------+
| > Dashboard      | [Search projects...] [Status v] [Sort v]               |
|   Projects       |                                                       |
|   Tasks          | +-------------------+ +-------------------+             |
|   Team           | | Project name      | | Project name      |             |
|                  | | Status / progress | | Status / progress |             |
|                  | | Owner / updated   | | Owner / updated   |             |
|                  | +-------------------+ +-------------------+             |
|                  |              [Previous] Page 1 [Next]                  |
+------------------+-------------------------------------------------------+
```

### Project Detail (`/projects/:id`)
```
+------------------+-------------------------------------------------------+
| TF TaskFlow      | Projects / Project name                               |
+------------------+-------------------------------------------------------+
| Navigation       | Project status / description             [Edit] [Delete]|
|                  | Progress: [==================------] 65%              |
|                  | Tasks                              [+ New task]       |
|                  | Task | Assignee | Priority | Due date | Status         |
|                  | ...                                                 |
|                  | Members                            [Add member v]    |
+------------------+-------------------------------------------------------+
```

### Team & Roles (`/team`)
```
+------------------+-------------------------------------------------------+
| TF TaskFlow      | Team & Roles                     [Create account]    |
+------------------+-------------------------------------------------------+
| Navigation       | Member        | Email          | Role       | Actions |
|                  | Name          | email          | [Manager v]| Remove  |
|                  | Name          | email          | [Member v] | Remove  |
|                  | Name          | email          | [Admin v]  |         |
+------------------+-------------------------------------------------------+
```
