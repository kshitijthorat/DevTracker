# Code0 Usage Log — DevTrack Development and Verification

This log records the major AI-assisted implementation, review, and verification cycles for the DevTrack workspace. It summarizes the work and evidence without treating unexecuted tests as completed.

## Cycle 1 — Foundation and Authentication

### Task Given to Code0

Create and audit the JavaScript/CommonJS Express and React/Vite foundation, then implement authentication, role authorization, validation, and Admin user management without enabling public Admin self-registration.

### Files Generated / Modified

- Root `.gitignore`
- `Server/package.json`, `Server/.env.example`, `Server/config/db.js`, `Server/app.js`, `Server/server.js`
- `Server/models/User.js`
- `Server/middleware/error.middleware.js`, `Server/middleware/auth.middleware.js`, `Server/middleware/role.middleware.js`, `Server/middleware/validate.middleware.js`
- `Server/utils/jwt.js`
- `Server/validators/auth.validator.js`, `Server/validators/user.validator.js`
- `Server/services/auth.service.js`, `Server/services/user.service.js`
- `Server/controllers/auth.controller.js`, `Server/controllers/user.controller.js`
- `Server/routes/auth.routes.js`, `Server/routes/user.routes.js`
- `client/vite.config.js`, `client/src/index.css`, `client/src/App.jsx`
- Registration/auth UI and context files under `client/src/`

### What I Reviewed

- Environment variable requirements, ignored secrets, CommonJS imports/exports, and installed backend dependencies.
- Middleware order, centralized HTTP status handling, password field selection/hash lifecycle, JWT cookie/Bearer behavior, and role gates.
- Registration form role payload, server validator/service policy, and dashboard route redirects.

### What I Tested

- Backend syntax and module loading, focused model/auth/RBAC checks, registration role behavior, and targeted frontend lint.
- Live `/api/health` checks against the connected MongoDB service.
- Browser sign-up/login flows and role-specific redirects in the later end-to-end pass.

### What I Corrected or Learned

- Registration originally ignored the selected role and forced `developer`; the service and validator were aligned so public signup honors `manager`, `developer`, and `client`.
- Public registration explicitly rejects `admin` to prevent privilege self-assignment; Admin provisioning belongs to authenticated administration or a trusted seed.
- The frontend stores the returned session token and restores the current session through `/api/auth/me`.

## Cycle 2 — Projects, Tasks, and Resource Isolation

### Task Given to Code0

Implement project/task management in the existing backend folder casing, validate user-role references and task assignment, and enforce resource-level project access.

### Files Generated / Modified

- `Server/models/Project.js`, `Server/models/Task.js`
- `Server/middleware/projectAccess.middleware.js`
- `Server/validators/project.validator.js`, `Server/validators/task.validator.js`
- `Server/services/project.service.js`, `Server/services/task.service.js`
- `Server/controllers/project.controller.js`, `Server/controllers/task.controller.js`
- `Server/routes/project.routes.js`, `Server/routes/task.routes.js`
- `Server/app.js`
- Project and task forms/tabs in `client/src/pages/ManagerDashboard.jsx`, `client/src/pages/DeveloperDashboard.jsx`, and `client/src/pages/ProjectDetailPage.jsx`

### What I Reviewed

- Mongoose schema field names, indexes, date ordering, task `isOverdue` virtual, and `completedAt` lifecycle.
- Active manager/client/developer reference checks, team assignment membership, `GET /my-tasks` route precedence, and project access by role.

### What I Tested

- Focused schema/virtual/validator checks, mocked service authorization cases, route protection, syntax/import checks, and live project/task workflows.
- Verified that a Developer not on a project receives a project-scoped `403`, while the assigned Developer can view and update their tasks.

### What I Corrected or Learned

- Task assignment must be checked against the project's `teamMembers`, not just whether a User ID exists.
- Resource access is role-specific: Admin globally, Manager by ownership, Developer by team membership, and Client by sponsorship.
- Past-due tasks are marked overdue only while incomplete.

## Cycle 3 — Accountability Workflows

### Task Given to Code0

Add bug reporting/reopening, code review decisions and turnaround, release readiness, entity comments, and project activity logs using the existing Mongoose schemas and project access rules.

### Files Generated / Modified

- `Server/models/Bug.js`, `Server/models/CodeReview.js`, `Server/models/Release.js`, `Server/models/Comment.js`, `Server/models/ActivityLog.js`
- Validators, services, controllers, and routes for bugs, reviews, releases, comments, and activity logs under `Server/`
- `Server/app.js`
- Related project workspace tabs and forms in `client/src/pages/ProjectDetailPage.jsx` and client-facing bug reporting in `client/src/pages/ClientDashboard.jsx`

### What I Reviewed

- Bug reopen history/count schema and atomic reopening behavior.
- Reviewer self-assignment prevention, review decision permissions, turnaround calculation, readiness counter definitions, comment entity references, and activity ordering.

### What I Tested

- Focused schema, validator, mocked service workflow, syntax/import, and protected-route checks.
- Live bug report → resolve → reopen, review request → approval, release readiness recomputation, comment submission, and activity log rendering.

### What I Corrected or Learned

- Reopening is a separate operation so history and `reopenCount` cannot be bypassed by a generic bug update.
- Readiness is recomputed from current open critical/high bugs, incomplete tasks, and non-approved reviews.
- Activity entries are sorted newest first and are supplemental audit records; logging failures do not crash the primary workflow.

## Cycle 4 — Role Dashboards and Recharts Analytics

### Task Given to Code0

Build role-specific dashboards and delivery analytics that reflect accessible project data, provide actionable quality/workload metrics, and render charts reliably.

### Files Generated / Modified

- Role dashboards and app routing under `client/src/pages/` and `client/src/App.jsx`
- `client/src/pages/ProjectDetailPage.jsx`
- `client/src/pages/AnalyticsPage.jsx`
- `Server/services/analytics.service.js`, analytics controller and route modules

### What I Reviewed

- Dashboard route guards and each role's project scope.
- DHS sub-score formulas, baseline handling, health bands, overdue/open/reopened definitions, review turnaround, workload threshold logic, and chart inputs.

### What I Tested

- Live role dashboards, project filter behavior, KPI output, absence of `NaN`/`undefined`, and non-zero dimensions for all Recharts containers.
- Workload/quality analytics responses and project-scoped analytics in the browser.

### What I Corrected or Learned

- Cold-start projects with no task, bug, completed-review, or pending-review data are marked `Baseline`; they are not represented as a confident evaluated score.
- Workload flags use strictly greater-than thresholds: more than five active items or more than thirty estimated task hours.
- DHS is a project-level workflow indicator, not an individual employee rating.

## Cycle 5 — E2E Browser Verification and Seed Script

### Task Given to Code0

Run live browser workflows across authentication, Admin controls, route guards, project/task work, resource isolation, accountability workflows, Client reporting, and analytics; then create a realistic reset-and-seed script and submission-ready documentation.

### Files Generated / Modified

- `Server/seed/seed.js` and the `seed` script in `Server/package.json`
- `README.md` and `CODE0_USAGE.md`
- No unrelated existing worktree changes were overwritten.

### What I Reviewed

- Exact `Server/` versus `client/` casing, the Mongoose schemas, backend/frontend package manifests, REST route modules, project access rules, and the production DHS/workload implementation.
- Current seed target database configuration before executing its explicitly destructive reset.

### What I Tested

- Live sign-up/login redirects, wrong-password feedback, session reload, Admin user list/self-deactivation and status toggle, route guards, and direct project isolation.
- Manager-created sponsored project and tasks, overdue status, Developer task completion, bug reopening, self-review exclusion, review turnaround, release readiness, comments/activity, Client bug reporting, and Analytics charts/filter.
- MongoDB persistence for roles, project references, task states, bug reopen history, review turnaround, readiness snapshot, comments, and activity ordering.
- The Phase 7 seed command against local MongoDB; verified the six demo accounts, three project DHS bands, connected relationships, and collection counts.

### What I Corrected or Learned

- Public Admin signup remains intentionally unavailable; test/admin data is provisioned through a trusted setup path.
- The seed command is explicitly destructive for its nine application collections, so it refuses `NODE_ENV=production` and must target a disposable development database.
- Seeded overdue dates are generated relative to the run date, and project health bands are reported using the same analytics service used by the application.

## Cycle 6 — Phase 8 Ticket, Blocker, DoD, Impact, and Aging Controls

### Task Given to Code0

Add human-readable shared task/bug ticket keys, task blocker/stall metadata, Definition-of-Done completion guards, review approval auto-sync, employee-owned My Impact analytics/export, and review-queue aging without changing existing DHS or overload formulas.

### Files Generated / Modified

- `Server/models/Project.js`, `Server/models/Task.js`, `Server/models/Bug.js`
- `Server/utils/ticketKey.util.js`, `Server/migrations/phase8-backfill.js`
- Task, Bug, Review, Analytics services/routes/controllers/validators and centralized error handling
- `Server/seed/seed.js`, `Server/package.json`, `Server/.env.example`
- `client/src/components/ui/TicketKeyBadge.jsx`, `Badges.jsx`
- Developer, Manager, Project Detail, Client, and Analytics frontend pages
- `README.md` and `CODE0_USAGE.md`

### What I Reviewed

- Existing CommonJS route/controller/service architecture and project-access middleware.
- Real Task, Bug, CodeReview, and Project enum/field names before adding identifiers or status behavior.
- The shared DHS formula and existing workload thresholds, which remained unchanged.
- Existing Task status endpoints and review decision flow to ensure all task completion transitions use one service function.

### What I Tested

- Phase 8 migration ran twice; the first run backfilled existing documents and the second run modified zero documents.
- Phase 7/8 seed ran against local MongoDB; FINPAY/HLTH/CORE retained Healthy/Moderate Risk/At Risk DHS bands.
- Live 10-request concurrent task creation produced 10 unique ticket keys.
- Live blocker checks produced `400` without a reason and `403` for Client; unblock cleared reason/timestamps.
- Live My Impact checks produced `403` for Manager and Client, developer metrics for the Developer, and a valid CSV `200` response.
- Analytics review queue returned pending count, average/oldest age, slow count, and oldest pending items.
- Client production build completed; only the existing large-bundle Vite chunk warning remained.

### What I Corrected or Learned

- Mongoose 9 migration update syntax required plain per-document saves rather than an unsupported update pipeline array.
- Project ticket counters must be incremented atomically and key changes rejected after ticket creation; backfill and seed assign task/bug keys through the same counter helper.
- My Impact and review/bug/workload privacy depend on server-side role and resource checks rather than frontend filtering.

## Cycle 7 — Phase 9 Flow, Criteria, Search, and Notifications

### Task Given to Code0

Add team/project flow metrics from task timestamps, atomic acceptance criteria with DoD blockers, safe task/bug filtering and pagination, and recipient-scoped in-app notifications. Preserve the existing DHS formula, RBAC, and shared task-status transition service.

### Files Generated / Modified

- `Server/models/Task.js`, `Server/models/Notification.js`, Phase 9 migration, seed, and package scripts
- Analytics, task, bug, review, comment, project, and notification services/controllers/routes/validators
- `client/src/pages/AnalyticsPage.jsx`, `ProjectDetailPage.jsx`, `NotificationsPage.jsx`, shared notification bell/layout, and notification URL utilities
- `README.md` and `CODE0_USAGE.md`

### What I Tested

- `npm run migrate:phase9` ran twice; after the earlier backfill, both runs modified zero documents. `npm run seed` recreated all nine collections and preserved FINPAY Healthy (100), HLTH Moderate Risk (69), and CORE At Risk (55).
- Flow values matched hand calculations for a small known set; insufficient-data behavior, first-start timestamp retention, and project-role scoping were checked.
- Acceptance-criteria concurrency, RBAC, 20-item cap, task update restriction, DoD blocker, safe search edge cases, combined filters, pagination totals, and CORS header exposure were checked.
- Live notification checks confirmed one recipient notification on task reassignment, actor exclusion, foreign notification IDs returning `404`, mark-all-read, and a forced notification-write failure being caught without blocking the caller.
- CORS exposed `X-Total-Count`; 125 unread-count polls succeeded. Browser checks covered the analytics flow panel, project workspace search persistence, notification dropdown/navigation, and `/notifications`; visibility simulation confirmed polling starts when visible and stops when hidden.
- Project deletion verification confirmed removal of tasks, bugs, reviews, releases, comments, activity logs, notifications, and the project record.
- Client production build and lint completed. The build retains the existing large-chunk warning; lint reports AuthContext warnings and ProjectDetailPage hook warnings, including the URL-state synchronization effect.

### What I Corrected or Learned

- Project deletion previously removed only tasks and the project, leaving other project-scoped records orphaned. The project service now deletes all associated resource collections together.
- The event recipient matrix has no client-facing event, so the seed includes demo notifications for Admin, Manager, and Developer roles; Clients still receive the shared bell and scoped notification page.
- There is no configured backend test suite; `npm test` remains a placeholder command.
