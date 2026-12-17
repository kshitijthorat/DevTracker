# DevTrack — Project Context

> Generated from a direct inspection of the repository on 2026-12-17.

## 1. Overview

**DevTrack** is a MERN-stack (MongoDB, Express, React, Node.js — JavaScript only, CommonJS backend, ESM/Vite frontend) **Software Delivery Quality & Accountability Platform**. Beyond basic task tracking, it tracks:

- **Task delivery & overdue status**
- **Bug reopen rates & regression history** (`reopenCount`, `reopenHistory`)
- **Code review turnaround** (`submittedAt`, `reviewedAt`, `turnaroundHours`)
- **Release readiness snapshots** (`openCriticalBugs`, `openHighBugs`, `incompleteTasks`, `pendingReviews`, `isReady`)
- **Project-scoped comments & activity audit logs**

---

## 2. Repository Layout

```text
DevTracker/
├── .gitignore
├── README.md                 # Covers Phases 1–3 (outdated vs. current Server/ code)
├── CODE0_USAGE.md            # Audit log for Phases 1 & 3
├── Server/                   # Express + Mongoose API (CommonJS)
│   ├── .env / .env.example
│   ├── app.js                # Express app, middleware, route mounting
│   ├── server.js             # Entrypoint: dotenv -> connectDB -> app.listen
│   ├── config/db.js          # Mongoose connection helper
│   ├── middleware/           # auth, role, projectAccess, validate, error
│   ├── models/               # 8 Mongoose schemas
│   ├── routes/               # 9 Express routers
│   ├── controllers/          # 9 request handlers
│   ├── services/             # 9 business-logic services
│   ├── validators/           # 8 express-validator rule sets
│   └── utils/jwt.js          # JWT signing & HttpOnly cookie + JSON response
└── client/                   # React 19 + Vite + Tailwind v4 frontend (ESM)
    ├── vite.config.js        # Proxies /api -> http://localhost:5000
    ├── .oxlintrc.json
    ├── index.html
    └── src/
        ├── main.jsx
        ├── index.css         # @import "tailwindcss";
        └── App.jsx           # Phase 1 health-check landing card only
```

---

## 3. Tech Stack & Dependencies

- **Backend (`Server/package.json`)**: `express` (^5.3.0), `mongoose` (^9.13.6), `bcryptjs` (^3.0.3), `jsonwebtoken` (^9.0.3), `cookie-parser` (^1.4.7), `cors` (^2.8.6), `helmet` (^9.0.0), `morgan` (^1.12.1), `express-rate-limit` (^8.7.6), `express-validator` (^7.3.2), `dotenv` (^18.0.10), `nodemon` (^3.1.14).
- **Frontend (`client/package.json`)**: `react` (^19.3.1), `react-dom` (^19.3.1), `vite` (^8.4.3), `@vitejs/plugin-react` (^6.3.1), `tailwindcss` (^4.3.5), `@tailwindcss/vite` (^4.3.5), `axios` (^1.22.0), `lucide-react` (^1.93.0), `react-router-dom` (^7.18.7), `react-hook-form` (^7.93.0), `recharts` (^3.11.3), `oxlint` (^1.97.0).

---

## 4. Current Implementation Status

### Git & Working Tree State
- Last commit: `c5c5e01` ("phase 2 updated and phase 3 completed").
- **Uncommitted work in `Server/`**: `Server/app.js` is modified and 24 new files are untracked, implementing the backend modules for **Bugs**, **Code Reviews**, **Releases**, **Comments**, and **Activity Logs**.

### What Is Implemented
1. **Core Backend Foundation (`Server/app.js`, `Server/server.js`, `Server/config/db.js`, `Server/middleware/error.middleware.js`)**:
   - Security & parsing middleware order: `helmet()`, `cors({ origin: process.env.CLIENT_URL, credentials: true })`, `express.json({ limit: '10kb' })`, `cookieParser()`, `morgan('dev')`.
   - `GET /api/health` returning service status and `mongoose.connection.readyState`.
   - `notFound` and `errorHandler` handling `CastError` (400), duplicate key `11000` (409), and custom `err.statusCode`.
2. **Authentication, RBAC & Users**:
   - Roles: `admin`, `manager`, `developer`, `client`.
   - Dual JWT transport in `protect` (`req.cookies?.token` or `Authorization: Bearer <token>`), verifying active user (`user.isActive`).
   - Self-registration forces `role: 'developer'`; rate-limited (`/register`, `/login` capped at 20 requests / 15 min).
   - Admin user CRUD & activation toggle (`Server/routes/user.routes.js`).
3. **Projects & Tasks**:
   - Project ownership & membership (`managerId`, `clientId`, `teamMembers`) validated against active users with matching roles.
   - Resource-level authorization via `canUserAccessProject` / `verifyProjectAccess`.
   - Task `isOverdue` virtual (`status !== 'done' && dueDate < now`), `completedAt` lifecycle timestamps, and assignee validation against `project.teamMembers`.
4. **Bugs, Code Reviews, Releases, Comments & Activity Logs (Uncommitted Backend)**:
   - **Bugs**: CRUD + `POST /api/bugs/:id/reopen` (increments `reopenCount`, appends to `reopenHistory`, resets `resolvedAt`, requires reason <= 500 chars).
   - **Code Reviews**: Request review (`POST /api/reviews`) transitions `todo`/`in_progress` tasks to `in_review`; reviewer cannot be requester; `PATCH /api/reviews/:id/decision` (`approved` / `changes_requested`) computes `turnaroundHours`; `PATCH /api/reviews/:id/resubmit` resets `changes_requested` reviews back to `pending`.
   - **Releases**: Admin/manager create & update status; `GET /api/releases/:id/readiness` recomputes `readinessSnapshot` (`openCriticalBugs`, `openHighBugs`, `incompleteTasks`, `pendingReviews`, `isReady`).
   - **Comments**: Scoped to `task`, `bug`, or `release` within an accessible project.
   - **Activity Logs**: Audit trail written by bug, review, and release services; queryable per project (`limit` 1–100).
5. **Frontend (`client/`)**:
   - Only Phase 1 is built: Vite `/api` proxy, Tailwind CSS v4 import, and `client/src/App.jsx` fetching `GET /api/health`.

### What Is Not Yet Built
- **Frontend application**: No routing, auth state/login pages, role-based dashboards, CRUD views, or `recharts` visualizations despite dependencies installed in `client/package.json`.
- **Analytics / Delivery Health Score (DHS)**: Planned in `README.md`, no routes/services exist yet.
- **Seed data & automated tests**: No seed script; `Server/package.json` `test` script is a placeholder error.

---

## 5. Data Models (`Server/models/`)

| Model | Key Fields & Relationships | Notable Constraints / Indexes |
|---|---|---|
| `User` | `name`, `email` (unique), `passwordHash` (`select: false`), `role`, `isActive`, `profile.{designation, department, avatarInitials}` | Hashes `passwordHash` on save; auto-generates `avatarInitials`; `{ role: 1, isActive: 1 }` |
| `Project` | `name`, `key` (unique, 2–8 uppercase alnum), `description`, `managerId` -> User, `clientId` -> User, `teamMembers` -> [User], `startDate`, `deadline`, `status` | `deadline >= startDate`; indexes on `managerId+status`, `clientId`, `teamMembers` |
| `Task` | `title`, `description`, `projectId` -> Project, `assignedTo` -> User, `createdBy` -> User, `priority`, `status` (`todo`, `in_progress`, `in_review`, `done`), `estimatedHours`, `dueDate`, `completedAt` | Virtual `isOverdue`; indexes on `projectId+status`, `assignedTo+status`, `projectId+dueDate+status` |
| `Bug` | `title`, `description`, `projectId` -> Project, `linkedTaskId` -> Task, `reportedBy` -> User, `assignedTo` -> User, `severity`, `status` (`open`, `in_progress`, `resolved`, `closed`, `reopened`), `reopenCount`, `reopenHistory[]`, `resolvedAt` | Indexes on `projectId+status`, `projectId+severity`, `assignedTo+status` |
| `CodeReview` | `projectId` -> Project, `taskId` -> Task, `requestedBy` -> User, `reviewerId` -> User, `prLink`, `summary`, `status` (`pending`, `changes_requested`, `approved`), `reviewNotes`, `submittedAt`, `reviewedAt`, `turnaroundHours` | Indexes on `projectId+status`, `reviewerId+status`, `taskId` |
| `Release` | `projectId` -> Project, `version`, `title`, `releaseNotes`, `targetDate`, `status` (`draft`, `ready_for_review`, `approved`, `released`, `blocked`), `approvedBy` -> User, `releasedAt`, `readinessSnapshot` | Unique `{ projectId: 1, version: 1 }`; index `{ projectId: 1, status: 1 }` |
| `Comment` | `projectId` -> Project, `entityType` (`task`, `bug`, `release`), `entityId`, `authorId` -> User, `body` | Index `{ entityType: 1, entityId: 1, createdAt: 1 }` |
| `ActivityLog` | `projectId` -> Project, `actorId` -> User, `action`, `entityType` (`project`, `task`, `bug`, `review`, `release`), `entityId`, `metadata` | Index `{ projectId: 1, createdAt: -1 }` |

---

## 6. API Surface (`Server/routes/`)

| Base Path | Endpoints | Access Control |
|---|---|---|
| `/api/health` | `GET /` | Public |
| `/api/auth` | `POST /register`, `POST /login`, `POST /logout`, `GET /me` | `/me` requires `protect`; `/register` & `/login` rate-limited |
| `/api/users` | `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/status` | `protect`; `GET /` allows `admin`/`manager`, all others `admin` only |
| `/api/projects` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` | `protect`; create/update/delete require `admin`/`manager` + `verifyProjectAccess` on `/:id` |
| `/api/tasks` | `GET /my-tasks`, `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/status` | `protect`; create/update require `admin`/`manager`; `/:id/status` allows `admin`/`manager`/assigned `developer` |
| `/api/bugs` | `GET /`, `POST /`, `PATCH /:id`, `POST /:id/reopen` | `protect` + project access; update restricted to `admin`/project `manager`/assigned `developer` |
| `/api/reviews` | `GET /`, `POST /`, `PATCH /:id/decision`, `PATCH /:id/resubmit` | `protect` + project access; decision by `admin`/project `manager`/assigned `reviewerId` |
| `/api/releases` | `GET /`, `POST /`, `GET /:id/readiness`, `PATCH /:id/status` | `protect` + project access; create & status update require `admin`/`manager` |
| `/api/comments` | `GET /`, `POST /` | `protect` + project access + entity belongs to project |
| `/api/activity-logs` | `GET /project/:projectId` | `protect` + project access |

---

## 7. Verification & Observations Found During Audit

### Checks Run
- `node -c` across all `.js` files in `Server/` (excluding `node_modules`): **Passed** (no syntax errors).
- `node -e "require('./Server/app')"`: **Passed** (`app.js loaded successfully`).
- `npm run lint` (`oxlint`) in `client/`: **Passed** (0 warnings, 0 errors across 3 files).
- Note: Live API/database runtime tests were not run because MongoDB/server processes were not started in this check.

### Gaps & Notable Details
1. **Documentation drift in `README.md`**: Lists `GET /api/auth/logout` (actual route is `POST /api/auth/logout`), omits Phases 4+ APIs (`bugs`, `reviews`, `releases`, `comments`, `activity-logs`), and refers to `server/` lowercase while the directory on disk is `Server/` (important on case-sensitive Linux/macOS filesystems).
2. **Project deletion cascade (`Server/services/project.service.js`)**: `deleteProject` deletes `Task` documents for the project, but does not delete associated `Bug`, `CodeReview`, `Release`, `Comment`, or `ActivityLog` documents.
3. **Release status gating (`Server/services/release.service.js`)**: `updateReleaseStatus` refreshes `readinessSnapshot` before saving, but does not block transitioning to `approved` or `released` when `readinessSnapshot.isReady === false` (if strict gating is desired, it must be enforced there).
4. **Activity log coverage**: `bug`, `review`, and `release` services call `logActivity(...)`; `project` and `task` services do not yet write `ActivityLog` entries despite `project` and `task` being valid `entityType` values in `ActivityLog`.
5. **Frontend & Analytics**: Client UI beyond `/api/health` and Delivery Health Score (DHS) analytics remain unimplemented.
