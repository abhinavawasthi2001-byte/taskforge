# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The Express/TypeScript/MongoDB API for TaskForge, an enterprise issue-tracking platform (Jira/Linear/
YouTrack-inspired). Completely separate from `../frontend` — they only communicate over HTTP, never
share code or types directly (the frontend maintains its own mirrored TypeScript types).

Deeper architectural writeups already exist in `../docs/`:

- `../docs/backend-architecture.md` — folder-by-folder rationale, request lifecycle, package choices.
- `../docs/phase-2-authentication.md` — auth flow, refresh-token rotation, RBAC, security decisions.
- `../docs/phase-3-workspaces.md` — multi-tenant workspace model, invitation/invite-link flows,
  permission design, cursor pagination trade-offs.
- `../docs/phase-4-projects.md` — project role/permission model, visibility-tiered access,
  templates, page consolidations.
- `../docs/phase-5-issues.md` — issue lifecycle, rich-text storage, real-time layer,
  activity-vs-history split, endpoint reconciliations.
- `../docs/phase-6-boards.md` — Kanban board/column/backlog model, LexoRank drag-and-drop
  ordering, board permissions, statistics definitions.
- `../docs/phase-7-sprints.md` — sprint lifecycle, planning/backlog model, burndown/burnup/
  velocity derivation, retrospective/standup design, release/version management.
- `../docs/phase-8-search-productivity.md` — cross-entity search architecture, the Query Language
  parser/compiler, saved searches/favorites/pinned items/recent history, permission scoping.
- `../docs/environment-variables.md` — what every env var does.

## Commands

```bash
npm run dev           # nodemon + ts-node, http://localhost:5000
npm run build          # tsc && tsc-alias (compiles to dist/, rewrites @/ aliases to relative paths)
npm run start            # node dist/server.js — run build first
npm run typecheck          # tsc --noEmit
npm run lint                 # eslint .
npm run lint:fix              # eslint . --fix
npm run format                  # prettier --write .
npm run format:check              # prettier --check .
```

No test framework is configured yet — there are no test files or test script.

Health check once running: `curl http://localhost:5000/api/health`.

### Local development database

`.env`'s `MONGODB_URI` may point at an Atlas cluster unreachable from a sandboxed environment. If
`mongod` connection fails, run against `mongodb-memory-server` instead:

```bash
node -e "
const { MongoMemoryServer } = require('mongodb-memory-server');
MongoMemoryServer.create({ instance: { port: 27017 } }).then(m => console.log(m.getUri()));
"
# then: MONGODB_URI=mongodb://127.0.0.1:27017/taskforge npm run start
```

## Architecture

**Layered, one direction only**: `routes → middlewares → controllers → services → repositories → models`.
Controllers never import a Mongoose model or construct a query — that always goes through a
repository, and business rules (lockout thresholds, token rotation, which emails to send) live in
`services/`, not `controllers/`. This is what makes `authService.login` or `authService.refresh`
readable as a sequence of decisions rather than a wall of `.findOne()`/`.updateOne()` calls.

**Path alias**: `@/*` → `src/*` (see `tsconfig.json`). `tsc-alias` rewrites these to relative imports
during build since Node can't resolve `tsconfig.json` paths at runtime.

**Response envelope**: every response is `{ success, message, data? }` or `{ success: false, message,
errors? }`, built exclusively via `sendSuccess`/`sendError` in `utils/apiResponse.util.ts`. Controllers
throw `ApiError(statusCode, message, errors?)` for expected failures; the centralized
`middlewares/errorHandler.middleware.ts` (mounted last, after `notFoundHandler`) is the only place
that ever turns an error into a JSON response. Every controller is wrapped in
`utils/asyncHandler.util.ts` so a rejected promise always reaches that handler.

**Auth**: JWT access tokens (15 min, `utils/jwt.util.ts`) + opaque refresh tokens (7 days, stored as
HMAC-SHA256 hashes, never plaintext — `utils/cryptoToken.util.ts`) delivered via an httpOnly cookie
scoped to `/api/auth` (`utils/refreshCookie.util.ts`). Refresh tokens rotate on every use with reuse
detection: replaying an already-used token revokes the entire session, not just that request. See
`services/auth.service.ts` (`refresh` method) and `../docs/phase-2-authentication.md` for the full
mechanism — this is the part most likely to need re-reading before touching auth code.

**RBAC**: `constants/roles.constants.ts` is the single source of truth for the role hierarchy
(`owner > admin > project_manager > developer > reporter > guest`) and the role→permission map.
`middlewares/authorize.middleware.ts` exposes both `authorizeRoles(...)` (exact role list) and
`authorizePermissions(...)` (preferred for feature routes — role→permission changes then don't touch
route files). Mount `authenticate` before either.

**Validation**: every mutating route runs a Zod schema via `middlewares/validate.middleware.ts`, which
_replaces_ `req.body` with the parsed/trimmed/defaulted output — controllers never re-validate.
Schemas live in `validators/*.validators.ts`; the password policy (`passwordSchema` in
`validators/auth.validators.ts`) is mirrored on the frontend for live UX feedback, but this is the
authoritative check.

**Security middleware stack** (`app.ts`, in order): `helmet` → `cors` (single allowed origin,
`credentials: true`) → `morgan` → `express.json` → `cookieParser` → `sanitizeRequest` (in-house
Mongo-operator-key stripper — not `express-mongo-sanitize`, which mutates `req.query`, a getter-only
property under Express 5) → static `/uploads` → rate-limited `/api` routes.

**Avatar storage**: `services/storage.service.ts` defines a `StorageDriver` interface (`saveAvatar`,
`deleteAvatar`, plus Phase 3's `save/deleteWorkspaceLogo`/`save/deleteWorkspaceCover`, Phase 4's
`save/deleteProjectIcon`/`save/deleteProjectCover`, and Phase 5's `save/deleteIssueAttachment`)
with a `local` implementation (writes to `UPLOAD_DIR/<folder>`, served statically) and a
`cloudinary` stub gated by `STORAGE_DRIVER` env var. Swapping to Cloudinary means implementing that
one interface — no caller changes. Issue attachments accept far more mime types than the
image-only avatar/logo/icon uploads (`middlewares/upload.middleware.ts#issueAttachmentUpload`), so
their extension is taken from the original filename rather than the small mime→extension table the
image uploads use.

**Workspaces (Phase 3)**: every Project/Issue/Sprint (future phases) belongs to a `Workspace`; a
user can belong to many. `WorkspaceMember.role` is a _separate_ role system from the global
`User.role` above — see `../docs/phase-3-workspaces.md` for why. `middlewares/workspaceAccess.middleware.ts`
exposes `requireWorkspaceMember` (attaches `req.workspaceMember`, 404s — not 403s — for both a
nonexistent workspace and a non-member, so private workspaces don't leak their existence),
`requireWorkspaceRole`/`requireWorkspacePermission` (mount after it), and
`requireWorkspaceMemberViaInvitation` (for the two admin-invitation routes whose path has no
workspace-id segment). Email invitations (`WorkspaceInvitation`, single-use, bound to one address)
and reusable invite links (a hashed token stored directly on `Workspace`) are separate flows with
different security properties — don't conflate them. Cursor pagination
(`utils/cursorPagination.util.ts`) fetches `limit + 1` rows sorted by `_id` descending as the
"more pages exist" signal; `workspaceMember.repository.ts#listForWorkspace` uses an aggregation
pipeline (not `find()+populate()`) because member search matches the _joined_ user's fields.

**Express 5 + ts-node gotcha**: global `Express.Request` augmentations (e.g.
`types/workspace.types.ts`, `types/project.types.ts`) only register under `ts-node`'s dev server if
the file is genuinely `require()`'d somewhere in the real import graph — an `import type`-only
reference is erased by TypeScript and silently never registers, even though `tsc --noEmit` passes
clean (its whole-program check doesn't have this issue). Fixed via explicit side-effect imports in
`app.ts`. Any new global augmentation file needs the same treatment or `npm run dev` will crash on a
property that `tsc` insists exists.

**Projects (Phase 4)**: every Project belongs to a `Workspace`; a workspace member can belong to
many of its projects, with a THIRD independent role system (`ProjectMember.role`) — see
`../docs/phase-4-projects.md` for why this doesn't collapse into `WorkspaceMember.role`.
`middlewares/projectAccess.middleware.ts#requireProjectAccess` resolves access by visibility:
`private` needs an explicit `ProjectMember` row (404 otherwise, non-disclosure); `internal`/`public`
grant any workspace member view-only access via `IMPLICIT_VIEWER_PERMISSIONS`, with
`req.projectMember` left `undefined`. `POST /api/projects` and `GET /api/projects` are flat (not
nested under `/workspaces/:id`) per the spec's literal endpoint list, so
`requireWorkspaceMemberForProjectCreate`/`...ForProjectList` read `workspaceId` from the body/query
instead of a route param. Adding a project member has no invitation step — `userId` must already be
a workspace member (`projectMember.service.ts#add`, 422 otherwise). `ProjectTemplate` is seeded at
boot (`seeds/projectTemplate.seed.ts`, idempotent upsert by `key`) from
`constants/projectTemplates.constants.ts` — that constants file is the actual source of truth for
what a new project is pre-populated with.

**Issues (Phase 5)**: the heart of the app — no fourth role system; `issue:*` permissions were
filled into Phase 4's `PROJECT_ROLE_PERMISSIONS` for real (`constants/projectRoles.constants.ts`).
`Issue.statusId`/`priorityId`/`labelIds` are FKs into the OWNING project's Phase 4
`ProjectStatus`/`ProjectPriority`/`ProjectLabel` collections, not a new enum or model — see
`../docs/phase-5-issues.md` for why. Issue routes are flat (`/api/issues`, not nested under
`/projects/:id`), so `middlewares/issueAccess.middleware.ts` re-resolves the same visibility-tiered
access rule `projectAccess.middleware.ts` uses, starting from the ISSUE instead of a project id
already in the URL (`requireIssueAccess` loads the issue → its project → applies Phase 4's rule).
Sub-resources whose PATCH/DELETE routes are flat too (comments, checklists, attachments) get their
own `require*Access` variant that walks issue → project the same way. Human-readable keys
("WEB-125") come from `models/counter.model.ts`, a generic atomic sequence collection — NOT a
counter field on `Project` — incremented via `repositories/counter.repository.ts#next`; moving an
issue to another project re-mints its key under the destination's own counter. `IssueActivity`
(human sentences) and `IssueHistory` (field-level old/new diffs, resolved to display strings AT
WRITE TIME) are two separate logs written from the same `issue.service.ts#update` call — don't
conflate them. Real-time (`socket/socketManager.ts`) is one Socket.IO server sharing the HTTP
port (`server.ts` wraps Express in a plain `http.Server` specifically for this); every room join is
re-verified against the same access rule as the REST middleware, so a socket can't leak a private
project/issue. Bulk endpoints (`/api/issues/bulk/*`) are flat and re-check permission PER ISSUE
inside `services/issueBulk.service.ts`, since one bulk call can span several projects.

**Boards (Phase 6)**: still no fourth role system — Board access piggybacks entirely on Phase 4's
`ProjectMember.role`/visibility, with a board's own `visibility` (`project`/`private`) only ever
NARROWING that (a `private` board 404s for anyone but its owner, checked in
`middlewares/boardAccess.middleware.ts`). `board:manage` (a Phase 4 placeholder) is now enforced for
real; a new, deliberately narrower `board:move_issue` permission gates dragging cards (granted down
to `reporter`) so triaging a board is a lower bar than restructuring it. Creating a board
auto-provisions one `BoardColumn` per the project's EXISTING `ProjectStatus` rows (ordered by
`ProjectStatus.order`) — there's no separate hardcoded "default columns" list; dragging a card into
a column sets `Issue.statusId` to that column's `statusIds[0]`. `BoardIssuePosition` (one row per
board+issue) unifies column placement AND backlog ordering: `columnId: null` means backlog, and an
issue with NO row at all is ALSO backlog, so a brand-new board never needs backfilling. `rank` is a
LexoRank-style fractional-indexing string (`utils/lexorank.util.ts`) — reordering one card only ever
rewrites its own row, unlike an integer `order` field. `PATCH /:id/move-issue` is the ONE
implementation backing three routes (`move-issue`, `reorder-issues`, `backlog/move` all call
`board.service.ts#moveIssues`) since same-column reorder, cross-column move, and backlog↔column move
are the same operation. Real-time reuses Issues' `project:${id}` room directly — there is no
dedicated board room. See `../docs/phase-6-boards.md` for the full reasoning (including the
necessary, minimal touch to Phase 5's `issue.service.ts#remove` to cascade-delete a deleted issue's
board positions too).

**Sprints, Releases & Versions (Phase 7)**: still no fourth role system — `sprint:manage` (a
Phase 4 placeholder) is now enforced for real and gates the full sprint lifecycle
(create/edit/delete/archive/duplicate/start/complete/reopen/cancel) plus Release/Version
management; a new, deliberately narrower `sprint:plan` gates only moving issues between the
backlog and a sprint during planning (granted down to `reporter`, mirroring `board:move_issue`'s
reasoning). A `Sprint.boardId` is REQUIRED (Board → Backlog → Sprint) — there is no project-wide
sprint list, only a board's own sprints. `Issue.sprintId` is a fast "current sprint" pointer kept
in sync by `sprint.service.ts`; the authoritative, timestamped membership history (when an issue
joined/left, its story points AT THE MOMENT the sprint started) lives in the separate `SprintIssue`
model — the same "denormalized current-state FK + separate history log" split Phase 6 used for
`BoardIssuePosition`. `SprintVelocity` is written exactly ONCE, at sprint completion, as a stable
historical snapshot (recomputing live would give a technically-live but factually wrong historical
number once source issues change later). Burndown/burnup are reconstructed on read from
`SprintIssue`'s commit-time snapshot plus `Issue.completedAt` — no separate day-by-day snapshot
table exists. A DAILY STANDUP's "Auto Generated Summary" is a REAL, computed draft from the
requesting user's own recent issue activity (`GET /:id/standups/suggest`), never a fabricated or
LLM-generated summary — this app's established honest-data principle. `Release`/`ReleaseNote`/
`ReleaseIssue` are project-scoped (not board-scoped — a release ships work across several
boards/sprints); issues attach via the `ReleaseIssue` join, deliberately NOT by repurposing Phase
5's free-text `Issue.fixVersion`. `Version` is structurally identical to Phase 4's `ProjectLabel`
and is nested under `/api/projects/:id/versions` rather than getting its own top-level router. See
`../docs/phase-7-sprints.md` for the full reasoning, including the necessary, minimal touches to
Phase 5's `issue.service.ts#remove` (cascade-delete `SprintIssue`/`ReleaseIssue` rows) and Phase 6's
`board.service.ts#remove` (cascade-delete a deleted board's sprints).

**Advanced Search, Saved Views & Productivity (Phase 8)**: adds ZERO new permission constants — every
operation is either an existing entity's own visibility rule (re-applied via
`services/searchScope.service.ts` instead of a per-request middleware) or inherently personal,
per-user state that only needs an ownership check. `searchScope.service.ts` replicates
`projectAccess.middleware.ts#requireProjectAccess`'s exact visibility rule as a query-scope resolver
— every cross-entity search result is narrowed to visible workspaces/projects BEFORE any regex runs,
never filtered after. The Query Language (`utils/queryLanguage/`) is tokenizer → parser (AST) →
compiler, with the compiler kept pure/synchronous/DB-free — all async name resolution
(`status = "Done"` → status ids) happens in `search.service.ts#buildCompileContext`, scoped to the
search's own visible projects. `Favorite`/`PinnedItem` are NEW, generic, polymorphic models covering
only Issue/Sprint/SavedSearch — Board's `favoritedByUserIds` array and Project's
`ProjectMember.isFavorite` boolean (both pre-existing) are untouched and keep their own dedicated
endpoints; a combined "My Favorites" page merges both sources client-side. `SavedSearch` backs BOTH
the spec's "Saved Views" and "Saved Searches" (the same object) and supports only `private`/
`workspace` visibility — no "Public," since this app is multi-tenant and a cross-tenant saved query
would leak data with no membership check. See `../docs/phase-8-search-productivity.md` for the full
reasoning, including why search stays regex-based (new text indexes exist as substrate only, mirroring
Issue's own already-established, still-regex-executed text index from Phase 5) and the additive-only
bulk-lookup methods added to `project`/`projectStatus`/`projectPriority`/`projectLabel`/`sprint`/
`issue`/`workspaceMember` repositories.

## Where to look

| Concern                                                            | File(s)                                                                                |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Env vars / config                                                  | `src/config/env.config.ts` — the only file that reads `process.env`                    |
| App assembly, middleware order                                     | `src/app.ts`                                                                           |
| Entry point                                                        | `src/server.ts`                                                                        |
| Route aggregation                                                  | `src/routes/index.routes.ts` (mounts `health`, `auth`)                                 |
| All 16 auth endpoints + their middleware chains                    | `src/routes/auth.routes.ts`                                                            |
| RBAC roles/permissions                                             | `src/constants/roles.constants.ts`                                                     |
| Models                                                             | `src/models/{user,session,refreshToken,verificationToken,passwordResetToken}.model.ts` |
| Persistence layer                                                  | `src/repositories/{user,session,token}.repository.ts`                                  |
| Auth state machine (register/login/refresh/logout/forgot/reset)    | `src/services/auth.service.ts`                                                         |
| Profile/password/avatar/session management                         | `src/services/user.service.ts`                                                         |
| Outbound email (logs to console in dev if `SMTP_HOST` unset)       | `src/services/email.service.ts`                                                        |
| Avatar storage driver                                              | `src/services/storage.service.ts`                                                      |
| Request DTOs / Zod schemas                                         | `src/validators/auth.validators.ts`                                                    |
| Public-facing DTO shapes                                           | `src/interfaces/auth.interface.ts`                                                     |
| JWT sign/verify                                                    | `src/utils/jwt.util.ts`                                                                |
| Opaque token generation + hashing                                  | `src/utils/cryptoToken.util.ts`                                                        |
| Password hashing                                                   | `src/utils/password.util.ts`                                                           |
| Refresh-cookie attributes                                          | `src/utils/refreshCookie.util.ts`                                                      |
| Mongoose doc → public DTO mapping                                  | `src/utils/userMapper.util.ts`                                                         |
| `req.auth` type augmentation                                       | `src/types/express.types.ts`                                                           |
| Auth guard (verifies access token)                                 | `src/middlewares/authenticate.middleware.ts`                                           |
| Role/permission guard                                              | `src/middlewares/authorize.middleware.ts`                                              |
| Rate limiters (general/auth/email tiers)                           | `src/middlewares/rateLimit.middleware.ts`                                              |
| Mongo-injection body sanitizer                                     | `src/middlewares/sanitize.middleware.ts`                                               |
| Avatar upload (multer, mime allowlist)                             | `src/middlewares/upload.middleware.ts`                                                 |
| Centralized error handling                                         | `src/middlewares/errorHandler.middleware.ts`                                           |
| Response envelope helpers                                          | `src/utils/apiResponse.util.ts`                                                        |
| Workspace-scoped roles/permissions                                 | `src/constants/workspaceRoles.constants.ts`                                            |
| Workspace routes (full endpoint list)                              | `src/routes/workspace.routes.ts`                                                       |
| Workspace/member/invitation membership + permission guards         | `src/middlewares/workspaceAccess.middleware.ts`                                        |
| Workspace CRUD/archive/statistics/activity logic                   | `src/services/workspace.service.ts`                                                    |
| Member role/status/removal/ownership-transfer logic (rank-checked) | `src/services/workspaceMember.service.ts`                                              |
| Email invitation + invite-link logic                               | `src/services/workspaceInvitation.service.ts`                                          |
| Cursor pagination helper                                           | `src/utils/cursorPagination.util.ts`                                                   |
| Search-aware member listing (aggregation pipeline)                 | `src/repositories/workspaceMember.repository.ts`                                       |
| Project-scoped roles/permissions                                   | `src/constants/projectRoles.constants.ts`                                              |
| Project routes (full endpoint list)                                | `src/routes/project.routes.ts`                                                         |
| Project membership + visibility-tiered access guards               | `src/middlewares/projectAccess.middleware.ts`                                          |
| Project CRUD/archive/duplicate/favorite/pin/dashboard logic        | `src/services/project.service.ts`                                                      |
| Project member add/role/status/removal/ownership-transfer logic    | `src/services/projectMember.service.ts`                                                |
| Project templates (seed source of truth)                           | `src/constants/projectTemplates.constants.ts`, `src/seeds/projectTemplate.seed.ts`     |
| Label/status/priority CRUD                                         | `src/services/project{Label,Status,Priority}.service.ts`                               |
| Issue routes (full endpoint list)                                  | `src/routes/issue.routes.ts`                                                           |
| Issue visibility-tiered access + comment/checklist/attachment sub-resource guards | `src/middlewares/issueAccess.middleware.ts`                     |
| Issue CRUD/archive/duplicate/move/convert/merge logic (the core state machine)     | `src/services/issue.service.ts`                                 |
| Issue key generation (atomic, per-project)                         | `src/models/counter.model.ts`, `src/repositories/counter.repository.ts`                |
| Comments/attachments/watchers/checklists/time-tracking/relations logic            | `src/services/issue{Comment,Attachment,Watcher,Checklist,TimeLog,Relation}.service.ts` |
| Bulk actions (per-issue permission re-check)                        | `src/services/issueBulk.service.ts`                                                     |
| Human activity feed vs field-level audit history                   | `src/services/issueActivity.service.ts`, `src/models/{issueActivity,issueHistory}.model.ts` |
| Real-time server (JWT handshake, rooms, presence/typing)            | `src/socket/socketManager.ts`                                                          |
| Issue DTOs / mapper                                                 | `src/interfaces/issue.interface.ts`, `src/utils/issueMapper.util.ts`                   |
| Board routes (full endpoint list)                                  | `src/routes/board.routes.ts`                                                           |
| Board/column/filter access guards                                  | `src/middlewares/boardAccess.middleware.ts`                                            |
| Board CRUD/archive/duplicate/favorite/pin/dashboard/column/drag logic | `src/services/board.service.ts`                                                      |
| LexoRank fractional-indexing rank strings (card ordering)          | `src/utils/lexorank.util.ts`                                                           |
| Board DTOs / mapper                                                | `src/interfaces/board.interface.ts`, `src/utils/boardMapper.util.ts`                   |
| Sprint routes (full endpoint list)                                 | `src/routes/sprint.routes.ts`                                                          |
| Sprint/goal access guards                                          | `src/middlewares/sprintAccess.middleware.ts`                                           |
| Sprint lifecycle/planning/dashboard/burndown/burnup/velocity/goals/retrospective/standup logic | `src/services/sprint.service.ts`                                     |
| Sprint DTOs / mapper                                               | `src/interfaces/sprint.interface.ts`, `src/utils/sprintMapper.util.ts`                 |
| Release routes (full endpoint list)                                | `src/routes/release.routes.ts`                                                         |
| Release access guards                                              | `src/middlewares/releaseAccess.middleware.ts`                                          |
| Release CRUD/notes/attached-issues logic                           | `src/services/release.service.ts`                                                      |
| Release DTOs / mapper                                              | `src/interfaces/release.interface.ts`, `src/utils/releaseMapper.util.ts`               |
| Version CRUD logic (nested under `/api/projects/:id/versions`)     | `src/services/version.service.ts`, `src/routes/project.routes.ts`                      |
| Search routes (full endpoint list)                                 | `src/routes/search.routes.ts`, `src/routes/favorite.routes.ts`, `src/routes/pinnedItem.routes.ts` |
| Permission scoping ("what can this user see") for all of search    | `src/services/searchScope.service.ts`                                                 |
| Query Language tokenizer/parser/compiler                           | `src/utils/queryLanguage/{tokenizer,ast.types,parser,compiler}.util.ts`                |
| Global search fan-out + Advanced Issue Search execution             | `src/services/search.service.ts`, `src/repositories/search.repository.ts`             |
| Saved Search / Favorite / Pinned / Recent Item / Command History logic | `src/services/{savedSearch,favorite,pinnedItem,recentItem,recentSearch,commandPalette}.service.ts` |
| Search DTOs / mapper                                                | `src/interfaces/search.interface.ts`, `src/utils/searchMapper.util.ts`                 |
