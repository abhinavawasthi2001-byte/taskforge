# TaskForge

Enterprise issue-tracking platform (Jira/Linear/YouTrack-inspired). Frontend and backend are fully
separate applications that communicate only over HTTP/WebSocket.

```
TaskForge/
├── frontend/   # Next.js 15 (App Router) + TypeScript + Ant Design
├── backend/    # Express + TypeScript + MongoDB/Mongoose
└── docs/       # Architecture, setup, and convention docs
```

## Documentation

- [Setup guide](./docs/setup-guide.md) — every command needed to install and run both apps.
- [Environment variables](./docs/environment-variables.md) — what each variable does.
- [Frontend architecture](./docs/frontend-architecture.md) — folder structure and package rationale.
- [Backend architecture](./docs/backend-architecture.md) — folder structure, request lifecycle, and
  package rationale.
- [Best practices](./docs/best-practices.md) — conventions to keep following in later phases.
- [Phase 2 — Authentication](./docs/phase-2-authentication.md) — auth/refresh-token flow, RBAC,
  security decisions, and the full auth folder structure.
- [Phase 3 — Workspaces](./docs/phase-3-workspaces.md) — multi-tenant workspace model,
  invitation/invite-link flows, permission design, and the full workspace folder structure.
- [Phase 4 — Projects](./docs/phase-4-projects.md) — project role/permission model,
  visibility-tiered access, templates, and the full project folder structure.

## Quick start

```bash
# Backend
cd backend && npm install && cp .env.example .env && npm run dev

# Frontend (separate terminal)
cd frontend && npm install && cp .env.example .env.local && npm run dev
```

Frontend: http://localhost:3000 · Backend: http://localhost:5000/api/health

## Status

**Phase 1 — complete.** Project scaffolding, tooling, folder structure, health check, and core backend
utilities (DB connection, centralized error handling, response helper, async handler, logger).

**Phase 2 — complete.** Full authentication & user management: registration with email verification,
login with account lockout, JWT access + httpOnly-cookie refresh tokens (rotation + reuse detection),
logout / logout-all, forgot/reset password, profile editing, avatar upload with cropping, active-session
management, and role-based access control. See
[docs/phase-2-authentication.md](./docs/phase-2-authentication.md).

**Phase 3 — complete.** Multi-tenant workspace & organization management: workspace CRUD (with
logo/cover upload, archive/restore), a sidebar workspace switcher with recent/search, email
invitations and reusable invite links, member management with rank-based role/permission
enforcement, ownership transfer, workspace statistics/activity, and a tabbed settings page. See
[docs/phase-3-workspaces.md](./docs/phase-3-workspaces.md).

**Phase 4 — complete.** Project management within a workspace: project CRUD (icon/cover upload,
archive/restore, duplicate, favorite/pin), 9 seeded creation templates, visibility-tiered access
(public/internal/private, including an "implicit viewer" tier for workspace members without
explicit project membership), a third independent role/permission system scoped to each project,
member management (no invitation step — members must already belong to the workspace), a project
dashboard (statistics, health, activity, upcoming deadlines), and per-project labels/statuses/
priorities. See [docs/phase-4-projects.md](./docs/phase-4-projects.md). Phase 5 begins on top of
this foundation.
