# DevTrack

DevTrack is a Software Delivery Quality & Accountability Platform. Unlike a generic task tracker, it connects project work to measurable delivery signals: on-time completion, bug severity and reopen history, code-review turnaround, release readiness, and developer workload.

The platform is designed to help teams understand delivery health and surface risk early. Its Delivery Health Score (DHS) is a project-level workflow indicator, not an individual performance rating.

## Tech Stack

| Area | Technologies |
|---|---|
| Backend | Node.js, Express 5, Mongoose, MongoDB, CommonJS |
| Authentication and security | JWT, bcryptjs, HttpOnly cookies, Bearer tokens, Helmet, CORS, express-rate-limit |
| Validation and logging | express-validator, Morgan |
| Frontend | React 19, React Router, Axios, Vite |
| Styling and charts | Tailwind CSS 4, Recharts, Lucide React |

## Folder Structure

The backend directory is case-sensitive in the repository: use `Server/` (capital S), not `server/`.

```text
DevTracker/
├── Server/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # HTTP handlers
│   ├── middleware/      # Auth, role, project access, validation, errors
│   ├── models/          # User, Project, Task, Bug, CodeReview, Release,
│   │                    # Comment, ActivityLog
│   ├── routes/          # REST API route modules
│   ├── seed/            # Demo data seed command
│   ├── services/        # Business logic and analytics
│   ├── validators/      # Request validation rules
│   ├── utils/           # JWT helpers
│   ├── app.js
│   ├── server.js
│   └── package.json
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/       # Role dashboards, project workspace, analytics
│   ├── vite.config.js
│   └── package.json
├── CODE0_USAGE.md
└── README.md
```

## Completed Phases

1. **Foundation:** Express/MongoDB startup, security middleware, centralized errors, health endpoint, Vite proxy, and Tailwind foundation.
2. **Authentication and user RBAC:** Password hashing, JWT cookie/Bearer authentication, validation, rate-limited login/registration, protected routes, and Admin user management.
3. **Projects, tasks, and resource isolation:** Project/task schemas and APIs, membership and assignment validation, task status/completion lifecycle, overdue detection, and project-level authorization.
4. **Accountability workflows:** Bug reporting and reopening history, code reviews and turnaround, release readiness, entity comments, and project activity logs.
5. **Role workspaces:** Admin, Engineering Manager, Developer, and Client dashboards, plus the interactive project workspace.
6. **Delivery analytics:** DHS calculations, quality/workload analytics, project filtering, and Recharts visualizations.
7. **Demo seed and documentation:** Interconnected role-based demo data, a reset-and-seed command, and this API, RBAC, analytics, and verification guide.
8. **Ticket accountability and delivery controls:** Atomic project ticket keys, blocker/stalling signals, shared task status transitions, Definition-of-Done guard, review auto-completion, employee-owned My Impact metrics, and review-queue aging.

## Setup

### Requirements

- Node.js compatible with the installed backend and frontend dependencies.
- A reachable MongoDB instance.

### Environment

Create `Server/.env` using `Server/.env.example` as a starting point. Configure:

| Variable | Purpose |
|---|---|
| `PORT` | Express port; local default is `5000` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Private signing secret; generate 64 random bytes and encode as hex |
| `JWT_EXPIRES_IN` | JWT lifetime, for example `7d` |
| `CLIENT_URL` | Comma-separated allowed browser origins; development defaults to `http://localhost:5173` |
| `NODE_ENV` | Runtime environment |
| `STALLED_HOURS` | Hours before an active task is considered stalled; default `48` |
| `REVIEW_SLA_HOURS` | Review aging SLA in hours; default `24` |

Do not commit `Server/.env` or use development secrets in production.

## Security

- Generate `JWT_SECRET` as a unique random value (for example, 64 random bytes encoded as hex). Startup warns about a missing, short, or common placeholder secret in development and refuses to start in production unless the secret is strong enough. Keep the local value in the ignored `Server/.env`; never commit it.
- `CLIENT_URL` is an explicit comma-separated origin allowlist. Development falls back to `http://localhost:5173` only when it is unset; requests without an `Origin` header are supported for server-to-server clients, while unlisted browser origins receive `403`.
- Session cookies are `HttpOnly`, `SameSite=Strict`, and `Secure` in production. The API also supports explicit Bearer tokens. This combination plus the strict CORS allowlist is used instead of deprecated `csurf`; no cookie-authenticated cross-site write flow is intended.
- Helmet supplies the standard security headers, including its default Content Security Policy. A zero-dependency request-body sanitizer removes null bytes, script blocks, and inline HTML event-handler attributes from string values while leaving password fields untouched. React continues to escape rendered text; sanitization is defense in depth, not a substitute for safe rendering.
- Auth endpoints retain their stricter rate limits. Mutating requests to `/api/tasks`, `/api/bugs`, `/api/reviews`, and `/api/comments` also have a per-IP limit of 120 requests per 15 minutes. Production Morgan logs omit query strings to avoid recording URL tokens or filter values.
- The backend currently has no binary upload flow, so Multer is not included. MFA is outside the current release scope. Run `npm audit` in both `Server/` and `client/` when updating dependencies.

### Install and run

From the repository root, install and start the backend:

```bash
cd Server
npm install
npm run dev
```

In another terminal:

```bash
cd client
npm install
npm run dev
```

The backend defaults to `http://localhost:5000`; Vite defaults to `http://localhost:5173` and proxies `/api` requests to the backend. Check `GET http://localhost:5000/api/health` for service and database status.

### Seed the demo database

```bash
cd Server
npm run migrate:phase8
npm run seed
```

**Destructive reset:** the seed command deletes all documents from the `User`, `Project`, `Task`, `Bug`, `CodeReview`, `Release`, `Comment`, and `ActivityLog` collections before inserting the demo data. This removes temporary QA accounts and any other records in those collections. It refuses to run when `NODE_ENV=production`; use it only with a local or disposable development database.

All six demo accounts use the shared password `Password123`.

| Email | Role | Demo identity |
|---|---|---|
| `admin@devtrack.io` | Admin | Rohan Deshmukh |
| `manager@devtrack.io` | Engineering Manager | Ananya Kulkarni |
| `dev1@devtrack.io` | Developer | Kshitij Thorat |
| `dev2@devtrack.io` | Developer | Sneha Patil |
| `client1@devtrack.io` | Client | Vikram Mehta |
| `client2@devtrack.io` | Client | Neha Joshi |

Public `POST /api/auth/register` intentionally accepts only `manager`, `developer`, or `client`; users cannot grant themselves the `admin` role. Admin accounts must be created by an authorized Admin or by a trusted administrative setup process such as this local seed script.

The seed creates three active projects with interconnected tasks, bugs, reviews, releases, comments, and activity records:

| Project | Expected DHS band | Seed characteristics |
|---|---|---|
| `FINPAY` | Healthy | Mostly completed work, fast approved reviews, and no critical bugs |
| `HLTH` | Moderate Risk | An overdue task, reopened high-severity bug, approved and pending reviews, blocked `v1.2.0` release |
| `CORE` | At Risk | Overdue tasks, open critical and reopened bugs, pending review, blocked preview release |

## Role-Based Access Control

All resource access is scoped to project membership unless the user is an Admin. The project schema has one `managerId`, so each project has a single owning manager.

| Capability | Admin | Engineering Manager | Developer | Client |
|---|---|---|---|---|
| View projects | All projects | Projects they manage | Projects where they are a team member | Projects they sponsor |
| Manage projects | Create, update, and delete any project | Create projects; update/delete owned projects | No | No |
| Manage tasks | Create/update tasks and status | Create/update tasks in owned projects | Change status of tasks assigned to them | No |
| Bugs | Report and manage bugs | Report and manage bugs in owned projects | Report bugs; update bugs assigned to them; reopen accessible resolved/closed bugs | Report bugs and reopen accessible resolved/closed bugs |
| Code reviews | Decide and resubmit | Decide reviews in owned projects; request/resubmit as allowed | Request reviews; decide reviews assigned to them; resubmit their requested review after changes | Project-scoped API access; review creation is subject to reviewer and membership rules |
| Releases | Create and update status | Create and update status in owned projects | View releases and readiness for accessible projects | View sponsored-project releases and readiness |
| Comments and activity | Project-scoped read/write; access all projects | Read/write in owned projects | Read/write in member projects | Read/write in sponsored projects |
| User management | List, create, update, activate/deactivate users | List users | No | No |
| Analytics | Dashboard, quality, workload | Dashboard, quality, workload for accessible projects | Dashboard and quality for accessible projects | Dashboard and quality for sponsored projects |

Additional constraints enforced by the API:

- Project managers, clients, and team members must be active users with the corresponding roles; task and bug assignees must belong to the project team.
- Only Admins and owning Managers can create or edit task details. Developers can change status only for their assigned tasks.
- Bug updates are restricted to Admins, the owning Manager, or the assigned Developer. Reopening requires a resolved/closed bug and a reason.
- A reviewer cannot assign themselves to a review. Review decisions are limited to Admins, the owning Manager, or the assigned reviewer.
- Only Admins and owning Managers can create releases or change release status. Any project member with access may evaluate readiness.
- The Admin UI prevents self-deactivation; the backend also rejects attempts to deactivate the current Admin.

## Delivery Health Score and Workload

For each project the backend calculates four sub-scores from 0 to 100 and rounds the weighted result:

```text
DHS = 0.40T + 0.20O + 0.25B + 0.15R
```

- **T — Task completion:** `completedTasks / totalTasks * 100`; 100 when there are no tasks.
- **O — On-time delivery:** `100 - overdueTasks / totalTasks * 100`; 100 when there are no tasks. Incomplete tasks whose due dates have passed count as overdue; completed tasks do not.
- **B — Bug stability:** `100 - 20 * openCriticalBugs - 10 * openHighBugs - 15 * reopenedBugs`, clamped to 0–100. Open includes `open`, `in_progress`, and `reopened`.
- **R — Review speed:** based on the average turnaround of reviews with a recorded turnaround. It is 100 for an average at or below 24 hours, 0 at or above 96 hours, and linearly scaled between those values. It is 100 when no completed review turnaround exists.

Health bands are **Healthy** (`DHS >= 80`), **Moderate Risk** (`60 <= DHS < 80`), and **At Risk** (`DHS < 60`). A project with no tasks, bugs, completed reviews, or pending reviews is marked **Baseline** (`insufficientData`) rather than presented as a meaningful evaluated score. Aggregate analytics excludes insufficient-data projects when at least one evaluated project exists.

Developer workload includes assigned tasks not marked `done` and assigned bugs in `open`, `in_progress`, or `reopened` status. Estimated hours sum active task estimates. A developer is flagged as overloaded when they have **more than 5 active items** (tasks plus bugs) **or more than 30 estimated hours**.

## REST API Reference

All routes are mounted under `/api`. Unless marked public, endpoints require a valid authenticated session (JWT cookie or Bearer token); resource endpoints also enforce project-level access.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | API and MongoDB connection status |
| `POST` | `/api/auth/register` | Public; manager/developer/client only | Create a non-admin account (rate limited) |
| `POST` | `/api/auth/login` | Public | Authenticate and issue session token (rate limited) |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Authenticated | Return the current user |
| `GET` | `/api/users` | Admin, Manager | List users; supports role, active-state, and search filters |
| `GET` | `/api/users/:id` | Admin | Get a user |
| `POST` | `/api/users` | Admin | Create a user with any supported role |
| `PATCH` | `/api/users/:id` | Admin | Update user details, role, or profile |
| `PATCH` | `/api/users/:id/status` | Admin | Activate/deactivate a user |
| `GET` | `/api/projects` | Authenticated; role scoped | List accessible projects; optional status filter |
| `POST` | `/api/projects` | Admin, Manager | Create a project |
| `GET` | `/api/projects/:id` | Project members | Get project details |
| `PATCH` | `/api/projects/:id` | Admin, owning Manager | Update a project |
| `DELETE` | `/api/projects/:id` | Admin, owning Manager | Delete a project and its tasks |
| `GET` | `/api/tasks/my-tasks` | Authenticated | List tasks assigned to the current user |
| `GET` | `/api/tasks/key/:ticketKey` | Project members | Resolve a task by human-readable ticket key |
| `GET` | `/api/tasks` | Authenticated; project scoped | List accessible tasks; supports project, status, priority, assignee, and overdue filters |
| `POST` | `/api/tasks` | Admin, owning Manager | Create a task |
| `GET` | `/api/tasks/:id` | Project members | Get a task |
| `PATCH` | `/api/tasks/:id` | Admin, owning Manager | Update task details or assignment |
| `PATCH` | `/api/tasks/:id/status` | Admin, owning Manager, assigned Developer | Change task status |
| `PATCH` | `/api/tasks/:id/block` | Admin, owning Manager, assigned Developer | Flag or clear a task blocker; Clients are forbidden |
| `GET` | `/api/bugs/key/:ticketKey` | Project members | Resolve a bug by human-readable ticket key |
| `GET` | `/api/bugs` | Authenticated; project scoped | List accessible bugs; supports status, severity, and reopened filters |
| `POST` | `/api/bugs` | Project members | Report a bug |
| `PATCH` | `/api/bugs/:id` | Admin, owning Manager, assigned Developer | Update permitted bug fields |
| `POST` | `/api/bugs/:id/reopen` | Project members | Reopen a resolved/closed bug with a reason |
| `GET` | `/api/reviews` | Authenticated; project scoped | List code reviews; supports project, status, and reviewer filters |
| `POST` | `/api/reviews` | Project members | Request a code review |
| `PATCH` | `/api/reviews/:id/decision` | Admin, owning Manager, assigned reviewer | Approve or request changes |
| `PATCH` | `/api/reviews/:id/resubmit` | Requester, Admin, owning Manager | Resubmit a review after requested changes |
| `GET` | `/api/releases` | Authenticated; project scoped | List accessible releases; optional status filter |
| `POST` | `/api/releases` | Admin, owning Manager | Create a release |
| `GET` | `/api/releases/:id/readiness` | Project members | Recompute and save release readiness |
| `PATCH` | `/api/releases/:id/status` | Admin, owning Manager | Update release status and refresh readiness |
| `GET` | `/api/comments` | Project members | List comments for an entity |
| `POST` | `/api/comments` | Project members | Add a comment to a task, bug, or release |
| `GET` | `/api/activity-logs/project/:projectId` | Project members | List project activity, newest first |
| `GET` | `/api/analytics/dashboard` | Authenticated; role scoped | Portfolio/project delivery metrics and DHS |
| `GET` | `/api/analytics/projects/:projectId` | Project members | Detailed project DHS and metrics |
| `GET` | `/api/analytics/workload` | Admin, Manager | Developer workload and overload flags |
| `GET` | `/api/analytics/quality` | Authenticated; role scoped | Bug reopen/severity, reviews, release-readiness, and additive review-queue aging analytics |
| `GET` | `/api/analytics/my-impact?range=30d\|90d\|all` | Developer only | Employee-owned personal impact metrics; `userId` is ignored/rejected and metrics use the current Developer |
| `GET` | `/api/analytics/my-impact/export?range=30d\|90d\|all` | Developer only | Download itemized personal impact metrics as formula-safe CSV |

## End-to-End Verification Summary

Live browser verification covered:

- Registration and role-specific login redirects, wrong-password feedback, and session restoration after reload.
- Admin user listing, self-deactivation protection, and deactivation/reactivation persistence.
- Role route guards and project-level isolation for a Developer not assigned to a project.
- Manager project creation, Client sponsorship, Developer assignment, task creation, and overdue detection.
- Developer task completion persistence, bug reopening and `reopenCount`, reviewer self-exclusion, review decisions and numeric turnaround.
- Release readiness recomputation, comments, chronological activity display, and Client bug reporting.
- DHS metrics, project filtering, and non-zero Recharts container dimensions.

The seed command is also verified against the current schemas and DHS calculation. It reports collection counts and each seeded project's actual DHS band.

## Known Limitations and Security Trade-offs

- Public registration does not allow self-assigned Admin roles. An Admin must be provisioned by an existing Admin or a trusted setup process.
- Each project has one `managerId`; co-management is not modeled.
- The app uses REST requests and refreshes rather than WebSockets or push updates.
- DHS is a heuristic aggregate of current task, bug, and review data. Cold-start projects are explicitly marked `Baseline`; the score should not be treated as an individual performance rating.
### Phase 8 RBAC and Completion Rules

- `PATCH /api/tasks/:id/block` allows Admin, the owning project Manager, or the assigned Developer. Clients are forbidden, and a reason is required when setting `isBlocked=true`.
- `GET /api/analytics/my-impact` and its CSV export allow Developers only. The server always uses `req.user._id`; a `userId` query parameter is ignored and never changes the privacy scope.
- A task cannot move to `done` while an open linked Bug or open Code Review exists. The API returns `409` with `blockers`, and the UI renders the blocker ticket keys and statuses.
- Approved reviews can auto-complete only an unblocked task with no remaining open linked bugs/reviews. Sync failures are logged and never fail the review approval response.
- Ticket keys are shared atomically across tasks and bugs per project. `npm run migrate:phase8` backfills keys and `statusChangedAt`; its second run reports zero modified documents.
