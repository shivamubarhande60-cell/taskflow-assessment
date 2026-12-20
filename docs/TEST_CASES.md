# Test Cases & Verification Results

## Automated API Integration Suite (`backend/tests/api.test.js`)

Run with:
```bash
npm test
```

| # | Test Case | Expected Result | Status |
| :- | :--- | :--- | :--- |
| 1 | `GET /api/health` | `200 OK` with `{ status: "ok" }` | Pass |
| 2 | Unauthenticated request to `/api/projects` | `401 Unauthorized` | Pass |
| 3 | Registration validation & duplicate email | `400` with field errors; `409` on duplicate; `201` on valid | Pass |
| 4 | Invalid login credentials | `401 Unauthorized` | Pass |
| 5 | RBAC on projects and tasks | Member blocked (`403`) from creating projects, deleting tasks, editing others' tasks, or changing title; allowed (`200`) to update own task status | Pass |
| 6 | Missing project/task IDs | `404 Not Found` | Pass |
| 7 | Task filtering & pagination | `?status=open&page=1&limit=2` returns matching paginated rows | Pass |
| 8 | Dashboard stats & Admin role update | Accurate counts; non-admin blocked (`403`); admin updates role (`200`) | Pass |

**Latest Run Summary**: 8 passed, 0 failed (`node --test tests/api.test.js`).
