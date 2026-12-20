# Test Cases & Verification Results

## 1. Automated API tests

Run with:
```bash
npm test
```
Both files run against an in-memory SQLite database seeded with the demo data.

### `backend/tests/api.test.js` (core journeys)

| # | Test Case | Expected Result | Status |
| :- | :--- | :--- | :--- |
| 1 | `GET /api/health` | `200` with `{ status: "ok" }` | Pass |
| 2 | Unauthenticated request to `/api/projects` | `401` | Pass |
| 3 | Registration with bad input, duplicate email, valid input | `400` with field errors; `409`; `201` with role `member` | Pass |
| 4 | Login with wrong password | `401` | Pass |
| 5 | Roles on projects and tasks | Member gets `403` creating projects, deleting tasks, editing others' tasks or changing a title; assignee may change status (`200`) | Pass |
| 6 | Missing project and task ids | `404` | Pass |
| 7 | Task filter and pagination (`status=open&limit=2`) | Only open tasks, at most 2 rows | Pass |
| 8 | Dashboard counts and role changes | Correct counts; manager gets `403`, admin gets `200` | Pass |

### `backend/tests/security.test.js` (permissions, bad input, failures)

| # | Test Case | Expected Result | Status |
| :- | :--- | :--- | :--- |
| 9 | Manager creates, edits or deletes a task in a project they neither own nor belong to | `403` each time; allowed (`200`) once added as a member | Pass |
| 10 | Member opens or lists a project they do not belong to | `403` on detail, absent from list | Pass |
| 11 | Garbage token, expired token, malformed JSON body | `401`, `401`, `400` | Pass |
| 12 | Task with short title, bad priority, bad date; non-numeric id; unknown project | `400` with field details; `400`; `404` | Pass |
| 13 | Searching for `%` | No rows (wildcard is treated as text) | Pass |
| 14 | Deleting a project | Its tasks are removed too (`404` afterwards) | Pass |
| 15 | Update own name; admin deletes users | `200`; blank name `400`; non-admin `403`; user who owns projects `409`; self `400`; unused user `204` | Pass |
| 16 | Unknown API route | JSON `404` | Pass |
| 17 | Repeated failed logins | `401` until the limit, then `429` with `Retry-After` | Pass |
| 18 | Admin creates a user with a selected role; manager attempts the same | Admin gets `201` with the selected role; manager gets `403` | Pass |
| 19 | Self-register as Manager/Admin with missing, wrong, or matching invitation code | Missing/wrong code gets `403`; matching role-specific code gets `201` with that role | Pass |

**Latest run:** 19 passed, 0 failed.

## 2. Manual / browser checks (production build, Chrome)

Run against `NODE_ENV=production node src/server.js` with freshly seeded data, using a scripted Chrome session.

| # | Journey | Result |
| :- | :--- | :--- |
| 1 | Wrong password on the login page shows "Invalid email or password." | Pass |
| 2 | Opening `/tasks` while signed out redirects to `/login` | Pass |
| 3 | Manager signs in and creates a project | Pass |
| 4 | Manager creates a task in it and assigns it to a team member | Pass |
| 5 | Typing 7 characters in the task search sends 1 request (debounced) | Pass |
| 6 | Team member sees no "New task" button | Pass |
| 7 | Team member changes the status of their task and sees a success message | Pass |
| 8 | Team member dashboard loads with scoped counts | Pass |
| 9 | A bad token saved in the browser sends the user back to login | Pass |
| 10 | Empty task form shows inline validation errors (see `screenshots/07-task-form-validation.png`) | Pass |
| 11 | Layouts at 1366px, 820px and 390px widths; task rows become cards on phones | Pass |
| 12 | No errors in the browser console on any page visited | Pass |

## 3. Not covered

- No automated UI tests; the browser checks above were run with a script but are not part of `npm test`.
- No load testing.
