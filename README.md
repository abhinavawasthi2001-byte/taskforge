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
- [Phase 5 — Issues](./docs/phase-5-issues.md) — issue lifecycle, rich-text editor, real-time
  layer, comments/attachments/checklists/time-tracking/relations, and the full issue folder
  structure.
- [Phase 6 — Boards](./docs/phase-6-boards.md) — Kanban boards/columns/backlog, `dnd-kit`
  drag-and-drop architecture, LexoRank card ordering, swimlanes/filters/statistics, and the full
  board folder structure.
- [Phase 7 — Sprints & Releases](./docs/phase-7-sprints.md) — sprint lifecycle & planning,
  burndown/burnup/velocity, retrospectives, daily standups, release & version management, and the
  full sprint/release folder structure.
- [Phase 8 — Search & Productivity](./docs/phase-8-search-productivity.md) — the Command Palette,
  the Query Language parser/compiler, saved searches/views, favorites, pinned items, recent
  activity, and the full search folder structure.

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
priorities. See [docs/phase-4-projects.md](./docs/phase-4-projects.md).

**Phase 5 — complete.** Issue management, the core of TaskForge: full issue CRUD (11 types,
create/edit/archive/restore/delete/duplicate/clone/move/convert-type/merge), a TipTap rich-text
editor (shared by descriptions and comments — bold/italic/lists/tables/images/links/@mentions/
emoji/checklists/code blocks/Markdown import-export), nested comment threads with reactions/pin/
resolve, drag-and-drop attachments with version history, checklists, time tracking (manual entries
+ start/pause/stop timers), typed issue relations (blocks/duplicates/depends-on/relates-to) plus
parent/child hierarchy for subtasks and epics, watchers/followers, a full activity feed and a
separate field-level audit history, saved-view filters ("My Issues", "Overdue", "Blocked", ...),
table/list/compact views, bulk actions, keyboard shortcuts, and a Socket.IO real-time layer (live
comments/status changes/presence/typing indicators). See
[docs/phase-5-issues.md](./docs/phase-5-issues.md).

**Phase 6 — complete.** Kanban boards, backlog & drag-and-drop: board CRUD (create/edit/archive/
restore/delete/duplicate/favorite/pin) across four types (Kanban/Scrum-placeholder/Personal/Team),
columns auto-provisioned from a project's own statuses with WIP limits and status mapping, a
`dnd-kit`-powered board supporting column drag, card drag (within and across columns), multi-select
drag, keyboard accessibility, and optimistic live reordering, LexoRank fractional-indexing card
ranks for O(1) reordering at scale, a dedicated Backlog page with search and bulk "move to board,"
read-only swimlane grouping (assignee/priority/epic/type/label), saved board filters, a board
statistics dashboard (active/completed/blocked counts, cycle/lead time, recent activity), and a
Socket.IO real-time layer reusing Issues' project room. See
[docs/phase-6-boards.md](./docs/phase-6-boards.md).

**Phase 7 — complete.** Sprints, agile planning & release management: full sprint lifecycle
(create/edit/delete/archive/duplicate/start/complete/reopen/cancel) scoped to a Scrum board, a
Planning surface moving issues between backlog and sprint with live capacity/overload tracking,
multiple per-sprint goals, an Active Sprint Board reusing Phase 6's Kanban board filtered to the
sprint's own issues, a dashboard with progress/burndown/burnup/velocity charts and blocked-issue/
upcoming-deadline/activity panels, sprint retrospectives (Went Well / Needs Improvement / Action
Items, voting, optional anonymous mode), daily standups with a real computed "suggest from my
activity" draft, and project-scoped release management (release CRUD, TipTap release notes,
attached issues) plus an independent per-project version taxonomy. See
[docs/phase-7-sprints.md](./docs/phase-7-sprints.md).

**Phase 8 — complete.** Advanced search, global filters & productivity: a Cmd/Ctrl+K Command
Palette (grouped cross-entity results across workspaces/projects/issues/boards/sprints/releases/
people/comments, recent searches/items, pinned shortcuts, quick actions, full keyboard navigation),
a hand-written Query Language parser/compiler (`status = "Done" AND priority = High order by
updated desc`, with relative dates like `LastWeek` and a `Me`/`Current` shorthand) powering both a
one-off Advanced Issue Search and reusable Saved Searches/Views (private or shared with a
workspace), a visual Query Builder for the common flat-AND/OR case, Smart View presets, a generic
Favorites/Pinned-Items mechanism for issues/sprints/saved searches (alongside Boards/Projects'
pre-existing favorite/pin buttons), and a Recently-Viewed + Recent-Searches activity page. See
[docs/phase-8-search-productivity.md](./docs/phase-8-search-productivity.md). Phase 9
(Notifications, Activity Center, Real-Time Collaboration & Team Communication) begins on top of
this foundation.
