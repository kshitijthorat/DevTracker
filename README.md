# DevTrack

**MERN-based Software Delivery Quality & Accountability Platform**

DevTrack is a delivery metrics and accountability platform that tracks software development workflow beyond a generic task board. It focuses on:

- **Delivery metrics**: task completion rates, timeline adherence
- **Bug reopen rates**: track and reduce regressions
- **Code review turnaround**: measure reviewer response times
- **Release readiness**: gate releases on status and health metrics

---

## Tech Stack & Folder Structure

### JavaScript MERN Dependencies

**Backend (Server/):**

| Dependency | Version |
|---|---|
| `express` | ^5.3.0 |
| `mongoose` | ^9.13.6 |
| `bcryptjs` | ^3.0.3 |
| `jsonwebtoken` | ^9.0.3 |
| `cookie-parser` | ^1.4.7 |
| `cors` | ^2.8.6 |
| `helmet` | ^9.0.0 |
| `morgan` | ^1.12.1 |
| `express-rate-limit` | ^8.7.6 |
| `express-validator` | ^7.3.2 |
| `dotenv` | ^18.0.10 |

**Frontend (client/):**

| Dependency | Version |
|---|---|
| `react` | ^19.3.1 |
| `react-dom` | ^19.3.1 |
| `@vitejs/plugin-react` | ^6.3.1 |
| `tailwindcss` | ^4.3.5 |
| `@tailwindcss/vite` | ^4.3.5 |
| `axios` | ^1.22.0 |
| `lucide-react` | ^1.93.0 |
| `react-router-dom` | ^7.18.7 |
| `react-hook-form` | ^7.93.0 |
| `recharts` | ^3.11.3 |

### Directory Tree

```text
DevTrack/
├── .gitignore
├── README.md
├── CODE0_USAGE.md
├── server/
│   ├── .env.example
│   ├── .env
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   └── error.middleware.js
│   ├── app.js
│   ├── server.js
│   └── package.json
└── client/
    ├── vite.config.js
    ├── index.html
    ├── package.json
    ├── src/
    │   ├── index.css
    │   ├── main.jsx
    │   └── App.jsx
    └── public/
```

---

## Phase-Wise Implementation Summary

### Phase 1 — Repository, Backend & Frontend Foundation (Completed)

Configured Express server, MongoDB connection (`config/db.js`), security middleware (helmet, cors, cookie-parser), centralized error handling (`notFound`, `errorHandler`), `GET /api/health`, and Vite + Tailwind frontend proxy setup (`/api` → `http://localhost:5000`).

### Phase 2 — Authentication, RBAC & User Management (Completed)

Built User schema with bcryptjs password hashing (`select: false`), dual-transport JWT auth (HttpOnly cookie + Bearer token), rate-limited `/api/auth` endpoints (register, login, logout, me), `protect` / `authorizeRoles` middleware, and Admin user management endpoints (`/api/users`).

### Phase 3 — Project & Task Management with Resource-Level Authorization (Completed)

Implemented Project and Task schemas (including `isOverdue` virtual and `completedAt` lifecycle timestamps), `projectAccess.middleware.js` for resource-level ownership checks, team membership validation on task assignment, and `/api/projects` + `/api/tasks` APIs.

### Upcoming Phases (Phases 4–7)

- Bug Reopen Tracking
- Code Reviews & Turnaround Metrics
- Release Readiness
- Activity Audit Logs
- Role-Based React Dashboards
- Delivery Health Score (DHS) Analytics
- Seed Data

---

## Setup, Environment Variables & Implemented API Endpoints

### Installation

```bash
# From repository root
npm install           # installs root deps (if any)
cd server && npm install
cd client && npm install
```

### Environment Variables

Create `server/.env` (based on `server/.env.example`):

| Variable | Value | Description |
|---|---|---|
| `PORT` | `5000` | Server port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/devtrack` | MongoDB connection string |
| `JWT_SECRET` | `devtrack_super_secret_change_in_production` | JWT signing secret |
| `JWT_EXPIRES_IN` | `7d` | JWT expiry |
| `CLIENT_URL` | `http://localhost:5173` | Frontend dev URL |
| `NODE_ENV` | `development` | Environment mode |

### Local Startup

```bash
# Start the server
cd server && npm run dev   # or: npm start

# Start the client (in a new terminal)
cd client && npm run dev
```

### Implemented API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service health + DB state |
| `GET` | `/api/auth/me` | protect | Current user profile |
| `POST` | `/api/auth/register` | public | Register new user |
| `POST` | `/api/auth/login` | public | Login (cookie + token) |
| `GET` | `/api/auth/logout` | protect | Clear JWT cookie |
| `GET` | `/api/users` | protect + admin/manager | List users |
| `GET` | `/api/projects` | protect | List projects for current user |
| `POST` | `/api/projects` | protect + manager/admin | Create project |
| `GET` | `/api/projects/:id` | protect + access | Get single project |
| `PATCH` | `/api/projects/:id` | protect + manager/admin | Update project |
| `DELETE` | `/api/projects/:id` | protect + manager/admin | Delete project |
| `GET` | `/api/tasks` | protect | List tasks (with filters) |
| `POST` | `/api/tasks` | protect + manager/admin | Create task |
| `GET` | `/api/tasks/my-tasks` | protect | Tasks assigned to current user |
| `GET` | `/api/tasks/:id` | protect + access | Get single task |
| `PATCH` | `/api/tasks/:id` | protect + manager/admin | Update task |
| `PATCH` | `/api/tasks/:id/status` | protect + admin/manager/developer | Update task status |

---

## Code0 Usage Log

_(auto-generated documentation of AI-assisted development cycles)_
