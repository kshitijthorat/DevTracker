# DevTrack

DevTrack is a Software Delivery Quality & Accountability Platform. Unlike a generic task tracker, it connects project work to measurable delivery signals: on-time completion, bug severity and reopen history, code-review turnaround, release readiness, and developer workload.

The platform is designed to help teams understand delivery health and surface risk early. Its Delivery Health Score (DHS) is a project-level workflow indicator, not an individual performance rating.

## Contents

- [Tech stack](#tech-stack)
- [Project structure](#folder-structure)
- [Architecture overview](#architecture-overview)
- [Completed phases](#completed-phases)
- [CodeZero contributions](#codezero-contributions)
- [Setup and demo data](#setup)
- [Security and role access](#security)
- [Delivery Health Score and flow metrics](#delivery-health-score-and-workload)
- [REST API reference](#rest-api-reference)
- [Landing page](#landing-page)
- [Screenshots](#screenshots)
- [Onboarding and Help](#onboarding-and-help)
- [Verification summary](#end-to-end-verification-summary)
- [Known limitations](#known-limitations-and-security-trade-offs)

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
│   │                    # Comment, ActivityLog, Notification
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
│   │   └── screenshots/  # README feature-gallery images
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

## Architecture Overview

This diagram shows the request flow in local development. The Vite server serves the React client and proxies `/api` requests to Express. The production web-server or hosting configuration is deployment-specific.

```mermaid
flowchart LR
    Browser[Browser] --> UI[React 19 client]
    UI --> Router[React Router<br/>public and protected routes]
    UI --> Auth[AuthContext<br/>session restore and role redirects]
    UI --> Axios[Axios client<br/>/api, cookie credentials, optional Bearer token]
    Auth --> Axios

    Axios --> Vite[Vite dev server<br/>client assets and /api proxy]
    Vite --> Express[Express API<br/>server.js connects DB, then loads app.js]
    Express --> Global[Global middleware<br/>Helmet, CORS, JSON parsing,<br/>body sanitization, cookies, logging]
    Global --> Routes[REST route modules]
    Routes --> Access[Route checks as required<br/>JWT, role and project access,<br/>validation, write limits]
    Access --> Handlers[Controllers and services<br/>business workflows and analytics]
    Handlers --> Models[Mongoose models]
    Models --> Mongo[(MongoDB)]

    Handlers -. failures .-> Errors[404 and centralized error handlers]
    Errors -. JSON error response .-> Axios
    Mongo --> Models
    Models --> Handlers
    Handlers --> Express
    Express --> Vite --> Axios
```

## Completed Phases

1. **Foundation (CodeZero):** Express/MongoDB startup, security middleware, centralized errors, health endpoint, Vite proxy, and Tailwind foundation.
2. **Authentication and user RBAC:** Password hashing, JWT cookie/Bearer authentication, validation, rate-limited login/registration, protected routes, and Admin user management.
3. **Projects, tasks, and resource isolation:** Project/task schemas and APIs, membership and assignment validation, task status/completion lifecycle, overdue detection, and project-level authorization.
4. **Accountability workflows:** Bug reporting and reopening history, code reviews and turnaround, release readiness, entity comments, and project activity logs.
5. **Role workspaces:** Admin, Engineering Manager, Developer, and Client dashboards, plus the interactive project workspace.
6. **Delivery analytics:** DHS calculations, quality/workload analytics, project filtering, and Recharts visualizations.
7. **Demo seed and documentation:** Interconnected role-based demo data, a reset-and-seed command, and this API, RBAC, analytics, and verification guide.
8. **Ticket accountability and delivery controls:** Atomic project ticket keys, blocker/stalling signals, shared task status transitions, Definition-of-Done guard, review auto-completion, employee-owned My Impact metrics, and review-queue aging.
9. **Flow, criteria, search, and notifications:** Team/project lead and cycle time, acceptance-criteria DoD checks, combined task/bug filters with pagination, and recipient-scoped in-app notifications.
10. **Onboarding and Help:** Role-specific tours, glossary hints, dashboard checklists, searchable role-relevant help, and contextual empty states.
11. **Public landing experience:** Lazy-loaded, reduced-motion-aware product overview with a workflow story, interactive DHS explainer, role previews, and feature summaries.

## CodeZero Contributions

The following work is credited to CodeZero:

| Area | Contribution |
|---|---|
| Phase 1 foundation | Completed the Express/MongoDB startup, security middleware, centralized errors, health endpoint, Vite proxy, and Tailwind foundation. |
| Login and registration | Added the Login and Registration module. |
| API checks | Tested the DevTrack website's API endpoints using Postman. |
| Documentation | Updated this README with project setup and implementation details. |

## Landing page

The public landing page lives in `client/src/landing/` and is lazy-loaded at `/`. Edit its visible copy, role descriptions, story steps, sample visuals, and footer details in `client/src/landing/data/content.js`. `AUTHOR_NAME` and `REPO_URL` are intentionally empty; their footer links are hidden until values are supplied.

The landing page uses the existing frontend packages:

- `motion` (`motion/react`) handles component reveals, role transitions, and the interactive score gauge.
- `gsap` and `ScrollTrigger` handle the desktop scroll story and scrubbed problem statement.
- `@gsap/react` scopes animation setup and cleanup to the story component lifecycle.
- `lenis` provides landing-only smooth scrolling and is synchronized with the GSAP ticker.

The page honors the system reduced-motion preference: smooth scrolling, pinned and scrubbed scroll effects, and decorative motion are disabled, while the same story and previews remain visible in static form. The pinned story is only enabled on viewports at least 1024px wide when reduced motion is not requested.

## Screenshots

The following screenshots show the public site and role-based workspaces using the local seeded demo data. The data is illustrative and changes when the seed data or application state changes. Images are stored in `client/public/screenshots/`.

### Public experience and authentication

| Landing page | Delivery Health Score explainer |
|---|---|
| <img src="client/public/screenshots/landing.jpg" alt="DevTrack landing page hero and sample workspace preview" width="460"> | <img src="client/public/screenshots/health-score-explainer.jpg" alt="Interactive Delivery Health Score formula, sliders, and gauge" width="460"> |

| Login | Registration |
|---|---|
| <img src="client/public/screenshots/login.jpg" alt="DevTrack Login page" width="460"> | <img src="client/public/screenshots/register.jpg" alt="DevTrack Registration page" width="460"> |

### Role dashboards

| Manager workspace | Developer workbench |
|---|---|
| <img src="client/public/screenshots/manager-dashboard.jpg" alt="Manager workspace with needs-attention and review-queue panels" width="460"> | <img src="client/public/screenshots/developer-dashboard.jpg" alt="Developer workbench with private My Impact summary and assigned tasks" width="460"> |

| Client portal | Admin console |
|---|---|
| <img src="client/public/screenshots/client-dashboard.jpg" alt="Client portal with sponsored project, release readiness, and issues" width="460"> | <img src="client/public/screenshots/admin-dashboard.jpg" alt="Admin console with user management and project overview" width="460"> |

### Project delivery and analytics

| Project workspace | Delivery analytics |
|---|---|
| <img src="client/public/screenshots/project-workspace.jpg" alt="Project workspace with task filters, ticket keys, statuses, and workflow tabs" width="460"> | <img src="client/public/screenshots/delivery-analytics.jpg" alt="Delivery analytics with DHS, flow metrics, charts, and review aging" width="460"> |

| In-app notifications |
|---|
| <img src="client/public/screenshots/notifications.jpg" alt="Recipient-scoped in-app notifications" width="460"> |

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
npm run migrate:phase9
npm run seed
```

**Destructive reset:** the seed command deletes all documents from the `User`, `Project`, `Task`, `Bug`, `CodeReview`, `Release`, `Comment`, `ActivityLog`, and `Notification` collections before inserting the demo data. This removes temporary QA accounts and any other records in those collections. It refuses to run when `NODE_ENV=production`; use it only with a local or disposable development database.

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

The seed creates three active projects with interconnected tasks, bugs, reviews, releases, comments, activity records, and demo notifications:

| Project | Expected DHS band | Seed characteristics |
|---|---|---|
| `FINPAY` | Healthy | Mostly completed work, fast approved reviews, and no critical bugs |
| `HLTH` | Moderate Risk | An overdue task, reopened high-severity bug, approved and pending reviews, blocked `v1.2.0` release |
| `CORE` | At Risk | Overdue tasks, open critical and reopened bugs, pending review, blocked preview release |

## Security

- Generate `JWT_SECRET` as a unique random value (for example, 64 random bytes encoded as hex). Startup warns about a missing, short, or common placeholder secret in development and refuses to start in production unless the secret is strong enough. Keep the local value in the ignored `Server/.env`; never commit it.
- `CLIENT_URL` is an explicit comma-separated origin allowlist. Development falls back to `http://localhost:5173` only when it is unset; requests without an `Origin` header are supported for server-to-server clients, while unlisted browser origins receive `403`.
- Session cookies are `HttpOnly`, `SameSite=Strict`, and `Secure` in production. The API also supports explicit Bearer tokens. This combination plus the strict CORS allowlist is used instead of deprecated `csurf`; no cookie-authenticated cross-site write flow is intended.
- Helmet supplies the standard security headers, including its default Content Security Policy. A zero-dependency request-body sanitizer removes null bytes, script blocks, and inline HTML event-handler attributes from string values while leaving password fields untouched. React continues to escape rendered text; sanitization is defense in depth, not a substitute for safe rendering.
- Auth endpoints retain their stricter rate limits. Mutating requests to `/api/tasks`, `/api/bugs`, `/api/reviews`, and `/api/comments` also have a per-IP limit of 120 requests per 15 minutes. Notifications are not behind this write limiter. Production Morgan logs omit query strings to avoid recording URL tokens or filter values.
- The backend currently has no binary upload flow, so Multer is not included. MFA is outside the current release scope. Run `npm audit` in both `Server/` and `client/` when updating dependencies.

## Role-Based Access Control

All resource access is scoped to project membership unless the user is an Admin. The project schema has one `managerId`, so each project has a single owning manager.

| Capability | Admin | Engineering Manager | Developer | Client |
|---|---|---|---|---|
| View projects | All projects | Projects they manage | Projects where they are a team member | Projects they sponsor |
| Manage projects | Create, update, and delete any project | Create projects; update/delete owned projects | No | No |
| Manage tasks | Create/update tasks and status; flag blockers | Create/update tasks and status in owned projects; flag blockers | Change status of assigned tasks; flag blockers on assigned tasks | No |
| Acceptance criteria | Add, edit, toggle, and remove | Add, edit, toggle, and remove in owned projects | Toggle completion on assigned tasks; read-only elsewhere | Read-only |
| Bugs | Report and manage bugs | Report and manage bugs in owned projects | Report bugs; update bugs assigned to them; reopen accessible resolved/closed bugs | Report bugs and reopen accessible resolved/closed bugs |
| Code reviews | Decide and resubmit | Decide reviews in owned projects; request/resubmit as allowed | Request reviews; decide reviews assigned to them; resubmit their requested review after changes | Project-scoped API access; review creation is subject to reviewer and membership rules |
| Releases | Create and update status | Create and update status in owned projects | View releases and readiness for accessible projects | View sponsored-project releases and readiness |
| Comments and activity | Project-scoped read/write; access all projects | Read/write in owned projects | Read/write in member projects | Read/write in sponsored projects |
| User management | List, create, update, activate/deactivate users | List users | No | No |
| Analytics | Dashboard, quality, workload, flow metrics | Dashboard, quality, workload, flow metrics for accessible projects | Dashboard and quality, project-scoped flow metrics, and My Impact | Dashboard, quality, and project-scoped flow metrics for sponsored projects |
| Notifications | Read and manage own notifications in accessible projects | Read and manage own notifications in accessible projects | Read and manage own notifications in accessible projects | Read and manage own notifications in sponsored projects |

Additional constraints enforced by the API:

- Project managers, clients, and team members must be active users with the corresponding roles; task and bug assignees must belong to the project team.
- Only Admins and owning Managers can create or edit task details. Developers can change status only for their assigned tasks.
- Bug updates are restricted to Admins, the owning Manager, or the assigned Developer. Reopening requires a resolved/closed bug and a reason.
- A reviewer cannot assign themselves to a review. Review decisions are limited to Admins, the owning Manager, or the assigned reviewer.
- Only Admins and owning Managers can create releases or change release status. Any project member with access may evaluate readiness.
- The Admin UI prevents self-deactivation; the backend also rejects attempts to deactivate the current Admin.
- Acceptance-criteria text, add, and removal are limited to Admins and the owning Manager. Completion toggles are also allowed to the assigned Developer; Clients cannot edit criteria.
- Notifications are always scoped to the authenticated recipient. Non-admin users only see notifications whose projects they can still access; another user's notification ID is indistinguishable from a missing one (`404`).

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

## Flow Metrics

Flow metrics are team/project-level and use task timestamps only; no individual developer lead-time or cycle-time endpoint is provided. Lead time is `completedAt - createdAt` for tasks completed in the selected range. Cycle time is `completedAt - startedAt` for completed tasks with a `startedAt`; tasks without `startedAt` are excluded from cycle-time samples but remain in lead-time samples. `startedAt` is set the first time a task enters `in_progress` and is not reset when its status changes later.

`GET /api/analytics/dashboard` and `GET /api/analytics/projects/:projectId` accept `range=30d|90d|all` (default `90d`) and include a `flow` object with median, nearest-rank p85, average, sample size, weekly throughput and median lead time for the last eight weeks (including empty weeks), and an `insufficientData` flag when fewer than three completed tasks are available. The UI displays **Not enough completed work yet** for insufficient data. Run `npm run migrate:phase9` to backfill `startedAt` from `statusChangedAt` for existing tasks currently in `in_progress`; it does not invent timestamps for other tasks and is idempotent.

## REST API Reference

All routes are mounted under `/api`. Unless marked public, endpoints require a valid authenticated session (JWT cookie or Bearer token); resource endpoints also enforce project-level access.

It is generally safe to document endpoint paths, methods, inputs, and access requirements in a README. Treat this README as public: never include `.env` values, live or reusable passwords, JWTs, session cookies, private production hostnames, or real customer/user data. Public seed credentials are appropriate only for disposable demo accounts and must never be valid in production. Endpoint visibility is not access control; authorization and validation must remain enforced by the server. This reference documents the API surface without publishing live credentials.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | API and MongoDB connection status |
| `POST` | `/api/auth/register` | Public; manager/developer/client only | Create a non-admin account (rate limited) |
| `POST` | `/api/auth/login` | Public | Authenticate and issue session token (rate limited) |
| `POST` | `/api/auth/logout` | Public | Clear the session cookie |
| `GET` | `/api/auth/me` | Authenticated | Return the current user |
| `PATCH` | `/api/users/me/onboarding` | Authenticated | Update onboarding state for the current user |
| `GET` | `/api/users` | Admin, Manager | List users; supports role, active-state, and search filters |
| `GET` | `/api/users/:id` | Admin | Get a user |
| `POST` | `/api/users` | Admin | Create a user with any supported role |
| `PATCH` | `/api/users/:id` | Admin | Update user details, role, or profile |
| `PATCH` | `/api/users/:id/status` | Admin | Activate/deactivate a user |
| `GET` | `/api/projects` | Authenticated; role scoped | List accessible projects; optional status filter |
| `POST` | `/api/projects` | Admin, Manager | Create a project |
| `GET` | `/api/projects/:id` | Project members | Get project details |
| `PATCH` | `/api/projects/:id` | Admin, owning Manager | Update a project |
| `DELETE` | `/api/projects/:id` | Admin, owning Manager | Delete a project and its tasks, bugs, reviews, releases, comments, activity logs, and notifications |
| `GET` | `/api/tasks/my-tasks` | Authenticated | List tasks assigned to the current user |
| `GET` | `/api/tasks/key/:ticketKey` | Project members | Resolve a task by human-readable ticket key |
| `GET` | `/api/tasks` | Authenticated; project scoped | List accessible tasks; supports `q`, status, priority, assignee, overdue, blocked, stalled, page, and limit filters |
| `POST` | `/api/tasks` | Admin, owning Manager | Create a task with optional initial acceptance criteria |
| `GET` | `/api/tasks/:id` | Project members | Get a task |
| `PATCH` | `/api/tasks/:id` | Admin, owning Manager | Update task details or assignment; criteria edits use the dedicated routes |
| `PATCH` | `/api/tasks/:id/status` | Admin, owning Manager, assigned Developer | Change task status |
| `PATCH` | `/api/tasks/:id/block` | Admin, owning Manager, assigned Developer | Flag or clear a task blocker; Clients are forbidden |
| `POST` | `/api/tasks/:id/criteria` | Admin, owning Manager | Atomically add an acceptance criterion (maximum 20) |
| `PATCH` | `/api/tasks/:id/criteria/:criterionId` | Admin, owning Manager; assigned Developer for completion toggle | Edit text or toggle criterion completion |
| `DELETE` | `/api/tasks/:id/criteria/:criterionId` | Admin, owning Manager | Remove an acceptance criterion |
| `GET` | `/api/bugs/key/:ticketKey` | Project members | Resolve a bug by human-readable ticket key |
| `GET` | `/api/bugs` | Authenticated; project scoped | List accessible bugs; supports `q`, status, severity, reopened, page, and limit filters |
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
| `GET` | `/api/analytics/my-impact` | Developer only | Personal impact; always scoped to the authenticated Developer |
| `GET` | `/api/analytics/my-impact/export` | Developer only | Formula-safe CSV export of personal impact |
| `GET` | `/api/notifications` | Authenticated; recipient and project scoped | List own notifications; supports unread, page, and limit filters |
| `GET` | `/api/notifications/unread-count` | Authenticated; recipient and project scoped | Return own accessible-project unread count |
| `PATCH` | `/api/notifications/:id/read` | Authenticated; notification recipient | Mark one notification as read; another user's ID returns `404` |
| `PATCH` | `/api/notifications/read-all` | Authenticated; recipient and project scoped | Mark all own accessible-project notifications as read |
| `GET` | `/api/analytics/my-impact?range=30d\|90d\|all` | Developer only | Employee-owned personal impact metrics; `userId` is ignored/rejected and metrics use the current Developer |
| `GET` | `/api/analytics/my-impact/export?range=30d\|90d\|all` | Developer only | Download itemized personal impact metrics as formula-safe CSV |

Each user has an `onboarding` field that persists completed/dismissed tours, checklist dismissal, and help-hint preference.

Paginated task, bug, and notification list responses retain their existing JSON bodies and expose the matching total through the `X-Total-Count` response header. The API CORS configuration exposes this header to browser clients.

## Phase 8 RBAC and Completion Rules

- `PATCH /api/tasks/:id/block` allows Admin, the owning project Manager, or the assigned Developer. Clients are forbidden, and a reason is required when setting `isBlocked=true`.
- `GET /api/analytics/my-impact` and its CSV export allow Developers only. The server always uses `req.user._id`; a `userId` query parameter is ignored and never changes the privacy scope.
- A task cannot move to `done` while an open linked Bug or open Code Review exists. The API returns `409` with `blockers`, and the UI renders the blocker ticket keys and statuses.
- Approved reviews can auto-complete only an unblocked task with no remaining open linked bugs/reviews. Sync failures are logged and never fail the review approval response.
- Ticket keys are shared atomically across tasks and bugs per project. `npm run migrate:phase8` backfills keys and `statusChangedAt`; its second run reports zero modified documents.

## Phase 9 Flow, Criteria, Search, and Notifications

- The Definition-of-Done check also blocks completion when a task has acceptance criteria and any remain incomplete; the `409` response includes a `criteria` blocker with the unmet texts. Tasks without criteria retain the Phase 8 behavior.
- Task and bug search is safely escaped and combined with the other filters using AND semantics. Project access is applied before these filters. `q` is capped at 100 characters; optional page/limit pagination defaults to 25 and caps at 100.
- `X-Total-Count` is available on task, bug, and notification list responses and is exposed by CORS.
- Notification events cover task assignment/blocking/review auto-completion; bug report/assignment/reopen; review request/decision; and task/bug comments. The actor is excluded, inactive and duplicate recipients are skipped, and notification writes are fire-and-forget. Recipients can only access their own notifications; non-admin results are filtered to projects they can still access. The bell polls unread count every 30 seconds only while the tab is visible.
- `npm run migrate:phase9` backfills only unset `startedAt` values for tasks currently `in_progress`, using `statusChangedAt`; it is safe to run repeatedly.
- Deleting a project removes its tasks, bugs, code reviews, releases, comments, activity logs, and notifications. Earlier behavior only removed tasks, which left the other project-scoped records orphaned; deletion now cleans them up in the project service.

## Onboarding and Help

- Role-specific welcome, project-workspace, and analytics tours start when a user has not completed or dismissed them. Users can replay the current page’s tour from the shared Help menu or replay an accessible tour from `/help`.
- Info tips use the shared glossary and follow the user’s persisted **Show help hints** preference. Tours can be skipped, and missing page anchors are skipped without blocking the workspace.
- Manager, Developer, and Client dashboards show a Getting Started checklist. Data-backed items are detected automatically; manually checked item progress is stored in that browser, while checklist dismissal is persisted to the current user’s onboarding settings.
- The protected Help Center searches role-relevant getting-started guidance, task guides, glossary entries, and tours. List views use contextual empty states, including clear-filter actions when searches return no results.

### How to edit tutorial content

- `client/src/onboarding/tours.js`: role-specific tour steps and text.
- `client/src/onboarding/glossary.js`: glossary definitions, tooltip text, and short action hints.
- `client/src/onboarding/checklists.js`: checklist labels and data-backed completion detectors.
- `client/src/onboarding/helpContent.js`: role-specific getting-started and guide text.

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

Phase 8 and 9 checks verified in this work:

- **Phase 8:** Ticket-key concurrency, blocker validation and Client denial, Developer-only My Impact, review aging, shared completion checks, and idempotent backfill.
- **Phase 9:** Flow calculations and role scope, `startedAt` retention, acceptance-criteria concurrency/RBAC/DoD, search edge cases, pagination totals and CORS exposure, notification recipient privacy and delivery-failure handling, visible-tab polling, and project-delete cleanup.

## Known Limitations and Security Trade-offs

- Public registration does not allow self-assigned Admin roles. An Admin must be provisioned by an existing Admin or a trusted setup process.
- Each project has one `managerId`; co-management is not modeled.
- Notifications are in-app and polled every 30 seconds while the browser tab is visible (no email, push, or real-time delivery); there is no scheduled stalled-task notification.
- There is no Git or CI data, so DORA metrics are limited to flow metrics derived from task timestamps.
- DHS is a heuristic aggregate of current task, bug, and review data. Cold-start projects are explicitly marked `Baseline`; the score should not be treated as an individual performance rating.
