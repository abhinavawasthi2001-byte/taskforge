# Phase 4 — Project Management

## Folder structure

### Backend (`backend/src/`)

```
constants/
  projectRoles.constants.ts       PROJECT_ROLES, rank map, permission list, role→permission map
  project.constants.ts             Visibilities/lifecycle statuses/status categories, seed defaults
  projectTemplates.constants.ts    The 9 selectable templates (labels/statuses/priorities per template)
models/
  project.model.ts                  Project document — profile fields, key/slug unique per workspace
  projectMember.model.ts             One row per (project, user) — role, status, favorite/pinned flags
  projectActivity.model.ts            Append-only audit log
  projectLabel.model.ts                Name/color/description/usageCount
  projectStatus.model.ts                Custom issue-workflow status (name/color/category/order)
  projectPriority.model.ts               Name/color/order
  projectTemplate.model.ts                Seeded, read-only reference data
seeds/
  projectTemplate.seed.ts                 Idempotent upsert of the 9 templates, run at boot
repositories/
  project.repository.ts                    list() — visibility-tiered filtering, see below
  projectMember.repository.ts               listForProject (aggregation), listForUserInWorkspace
  projectActivity.repository.ts, projectLabel.repository.ts, projectStatus.repository.ts,
  projectPriority.repository.ts, projectTemplate.repository.ts
services/
  project.service.ts                        CRUD, archive/restore, duplicate, favorite/pin, dashboard
  projectMember.service.ts                   Add/update/remove/transfer — rank-checked, no invitation
  projectLabel.service.ts, projectStatus.service.ts, projectPriority.service.ts, projectTemplate.service.ts
validators/
  project.validators.ts                     Zod DTOs for every mutating route
middlewares/
  projectAccess.middleware.ts                requireProjectAccess / requireProjectRole /
                                              requireProjectPermission / requireWorkspaceMemberForProjectCreate /
                                              requireWorkspaceMemberForProjectList
utils/
  projectMapper.util.ts                      Mongoose doc → DTO mapping
interfaces/
  project.interface.ts                       ProjectDto/ProjectMemberDto/ProjectDashboardDto/etc.
controllers/ + routes/project.routes.ts, routes/projectTemplate.routes.ts
```

### Frontend (`frontend/src/`)

```
types/project.types.ts                  Mirrors every backend DTO by hand, plus role/permission enums
validators/project.schemas.ts           Zod schemas for create/update/member/label/status/priority forms
services/project.service.ts             Every /api/projects (+ /api/project-templates) call
constants/projectStorage.constants.ts    localStorage keys for the active/recent project selector, per workspace
contexts/ProjectContext.ts + ProjectProvider.tsx
  Owns the active project WITHIN the active workspace — one level below WorkspaceProvider. Resets
  whenever the workspace changes (each workspace has its own storage key).
hooks/useProject(s|Members|Activity|Dashboard|Labels|Statuses|Priorities|Templates).ts
  Thin TanStack Query wrappers, one per resource.
components/project/
  ProjectCard, ProjectAvatar, ProjectSwitcher, ProjectStatistics, ProjectActivityTimeline
  ProjectMemberCard, MemberAvatarGroup, FavoriteButton, PinButton, ProjectTemplateCard
  RoleBadge/VisibilityBadge/LifecycleStatusBadge/MemberStatusBadge/HealthBadge, LabelBadge, StatusBadge, PriorityBadge
  AddProjectMemberModal, ProjectIconUpload, ProjectCoverUpload
app/(dashboard)/workspaces/[id]/projects/
  page.tsx                     List (All/My/Favorites/Pinned/status filters, search, cursor "Load more")
  new/page.tsx                  Create (template gallery + profile form)
  [projectId]/page.tsx           Dashboard (stats, health, activity, recent members, quick actions)
  [projectId]/members/page.tsx    Full member table (role/status edits, remove, transfer ownership)
  [projectId]/settings/page.tsx    Tabbed settings (see "Page consolidations" below)
```

## Why project roles are a THIRD, independent role system

`User.role` (Phase 2, platform-wide) → `WorkspaceMember.role` (Phase 3, per workspace) →
`ProjectMember.role` (Phase 4, per project) is a strict hierarchy of independently-checked scopes.
The same person can be a workspace Admin who is only a Reporter on one specific project and has no
row at all on another. Each layer only knows about the layer directly below it —
`projectAccess.middleware.ts` checks workspace membership via `workspaceMemberRepository` directly;
it never imports or reasons about `WorkspaceMember.role`'s permission set for project-level
decisions. Same reasoning as Phase 3's write-up on keeping workspace roles separate from the global
role — applied one layer deeper.

## Visibility-tiered access — the "implicit viewer" concept

Unlike Phase 3, where workspace access is strictly member-or-404, project access has three tiers:

- **`private`**: requires an explicit, active `ProjectMember` row — 404 otherwise (existence
  hidden), identical to Phase 3's non-disclosure rule.
- **`internal`**: any active member of the parent workspace can **view** it, with or without an
  explicit `ProjectMember` row.
- **`public`**: same as internal in this phase (no cross-workspace/anonymous access implemented) —
  the distinction exists in the schema for a later phase to widen without a migration.

A workspace member who can see an internal/public project but has no `ProjectMember` row gets
`req.projectMember === undefined`, and `requireProjectPermission` falls back to
`IMPLICIT_VIEWER_PERMISSIONS` (`['project:view']`) rather than 500ing or silently granting nothing.
The frontend mirrors this: `ProjectDto.myRole` is `null` for an implicit viewer, and
`ProjectRoleBadge` renders that as a plain "Viewer" tag. A permission gap on a project the caller
can already see is a genuine **403** (they know it exists); a private project they're not a member
of is **404** (existence hidden) — verified live for both cases.

## No separate `isArchived` flag

`Project.status` (`planning | active | completed | archived`) already has an unambiguous slot for
"archived" — unlike `Workspace`, which had no general lifecycle enum and so needed its own
`isArchived` boolean. Adding a second flag here would risk the two disagreeing (a `status: 'active'`
project with `isArchived: true`, or vice versa). Archiving a project is exactly `status: 'archived'`;
restoring sets it back to `'active'`.

## "Duplicate" and "Clone" are the same operation

The spec's action list names both `Duplicate Project` and `Clone Project`, but the endpoint list has
only `POST /:id/duplicate`. Rather than inventing a second, functionally identical endpoint for
"Clone," both map to `project.service.ts#duplicate`: it copies profile fields, labels, statuses, and
priorities into a new project owned by whoever triggered it — **not** members or issues. Verified
live: duplicating a project named "Website Redesign" (key `WR`) produced "Website Redesign (Copy)"
with an auto-generated unique key `WR2`.

## Issue Types are a fixed constant list, not a per-project model

The spec's database model list has no dedicated "IssueType" model, and the endpoint list gives full
CRUD to Labels/Statuses/Priorities but nothing to issue types — only `defaultIssueType` is
mentioned as a project field. `constants/project.constants.ts#ISSUE_TYPES` (`task | bug | story |
epic | subtask`) is therefore a fixed system list; the Settings → Issue Types tab is read-only
informational, and the only configurable surface is picking the project's default from that list
(General tab). Custom per-project issue types are left for a later phase to promote into a real
resource, consistent with the endpoint list's own omission.

## No invitation flow for project members

Bringing someone into a **workspace** (Phase 3) needs an invitation because they might not have any
relationship with it yet. Bringing someone into a **project** never needs one: `input.userId` must
already be a member of the project's parent workspace (checked in
`projectMember.service.ts#add`, 422 otherwise) — the workspace already vetted them. Adding a project
member is therefore immediate, with a best-effort notification email
(`emailService.sendAddedToProjectEmail`, fire-and-forget via `.catch()`) rather than an
accept/reject step. `AddProjectMemberModal` reflects this: it's a picker over the workspace's
existing members (bounded to the first 100, searchable client-side), not an email-invite form.

## Denormalized `workspaceId` on `ProjectMember`

`ProjectMember` stores `workspaceId` alongside `projectId`, copied from the parent `Project` at
creation. Without it, resolving "every project I belong to in this workspace" (the Projects List
page, the sidebar switcher) would need a two-step fetch: list the workspace's project ids, then
query memberships filtered to that id set. With it, `projectMemberRepository.listForUserInWorkspace`
is a single indexed query (`{ workspaceId, userId }`) — the same trade-off Phase 3 made denormalizing
`Workspace.ownerId` from its owning `WorkspaceMember` row.

## Project Sorting — a documented simplification

`GET /api/projects` supports `sort=recent_created|recent_updated|alphabetical`.
`recent_created` (the default) is true cursor pagination on `_id`, identical to every other list in
this app. The other two sorts fetch a single bounded window (200 rows, see
`BOUNDED_SORT_FETCH_LIMIT` in `project.repository.ts`) and return `nextCursor: null` — correct
cursor-stable pagination on a non-creation-order field needs a compound cursor (sort-field value +
`_id` tiebreaker), which this phase doesn't implement. Fine at realistic per-workspace project
counts (tens, not thousands); revisit if that assumption stops holding.

## Cascade deletion

Deleting a project removes its `ProjectMember`, `ProjectLabel`, `ProjectStatus`, and
`ProjectPriority` rows — nothing should reference a project that no longer exists. `ProjectActivity`
is deliberately left in place as a historical record, identical to Phase 3's treatment of
`WorkspaceInvitation`/`WorkspaceActivity` on workspace deletion.

## Page consolidations (explicit deviations from a literal one-page-per-feature reading)

- **Project Details** is the **Project Dashboard** — no separate "details" page, same reasoning as
  Phase 3 folding Workspace Profile into the Workspace Dashboard.
- **Edit Project** is the Settings → **General** tab, not a standalone page — it's the same
  `updateProjectSchema`/`PATCH /:id` under the hood as everything else in Settings.
- **Templates** is a step inside **Create Project** (a template gallery above the profile form), not
  a standalone page — the spec's own note ("Template Selection During Creation") already frames it
  this way.
- **Archived Projects** / **Favorite Projects** are filter tabs on the Projects List page (`filter=
archived|favorites|pinned`), not separate routes — same treatment as Phase 3's
  Active/Archived/Owned/Joined workspace filters.
- **Settings → Members** tab links out to the dedicated Members page rather than duplicating its
  table — identical reasoning to Phase 3's Workspace Settings.
- **Settings → Appearance** (icon/cover upload) and an **Audit Log** tab were added beyond the
  spec's literal Project Settings tab list, for the same reason Phase 3 added them to Workspace
  Settings: icon/cover need real crop-upload UI that doesn't fit a general-fields tab, and the
  Dashboard's activity widget needed a full paginated view somewhere.

## Additive-only changes to Phases 1–3 files

- `storage.service.ts`: added `saveProjectIcon`/`deleteProjectIcon`/`saveProjectCover`/
  `deleteProjectCover` to the `StorageDriver` interface — same `saveToFolder`/`deleteFromFolder`
  helpers, new folder names (`project-icons`, `project-covers`).
- `email.service.ts`: added `sendAddedToProjectEmail`.
- `server.ts`: added one line calling `seedProjectTemplates()` after `connectDatabase()`.
- `app.ts`: added a second side-effect import, `import '@/types/project.types'` — same ts-node/tsc
  gotcha as Phase 3's `workspace.types.ts` import (see below).
- `Sidebar.tsx`: the "Projects" nav item now links to the active workspace's project list
  (`ROUTES.workspaceProjects(workspaceId)`) instead of the Phase 1 static placeholder, and a
  `ProjectSwitcher` renders below `WorkspaceSwitcher`. Issues/Boards/Sprints/Reports nav items are
  **unchanged** (still static placeholders) — those modules don't exist yet, so there's nothing to
  scope them to; project-scoping those arrives with the phases that implement them.
- `cropImage.util.ts`/`routes.constants.ts`: extended the same way Phase 3 extended them (no
  behavior change for existing callers).

## API endpoints

All under `/api/projects`, plus a small read-only `/api/project-templates`:

```
POST   /                                Create project (workspaceId in body; requires WORKSPACE project:manage)
GET    /                                 List (cursor + filter + sort + search; workspaceId in query)
GET    /:id                               Get one
PATCH  /:id                                Update (project:edit)
DELETE /:id                                 Delete (owner only)
POST   /:id/archive | /:id/restore            project:edit
POST   /:id/duplicate                          project:edit — see "Duplicate and Clone" above
POST   /:id/favorite | /:id/pin                 Toggle — requires an explicit ProjectMember row
GET    /:id/dashboard                            Aggregate: statistics + health + activity + members + deadlines
GET    /:id/activity                              Full paginated activity feed
GET/PATCH /:id/settings                            Same handlers as GET/PATCH /:id
POST/DELETE /:id/icon | /:id/cover                  Icon/cover upload+delete
GET    /:id/members                                  Cursor-paginated, search-aware member list
POST   /:id/members                                   Add an existing workspace member (member:manage)
PATCH/DELETE /:id/members/:memberId                    Role/status change, removal
POST   /:id/transfer-ownership                          Owner only
GET/POST/PATCH/DELETE /:id/labels[/:labelId]              Full CRUD (GET added — see below)
GET/POST/PATCH/DELETE /:id/statuses[/:statusId]            Full CRUD (GET added)
GET/POST/PATCH/DELETE /:id/priorities[/:priorityId]         Full CRUD (GET added)
GET    /api/project-templates                                Read-only list of the 9 seeded templates (added)
```

`GET` list endpoints for labels/statuses/priorities are additions beyond the spec's literal list
(which only gave POST/PATCH/DELETE) — a management UI can't work without a way to fetch the current
list, the same gap-filling Phase 3 did for its own settings sub-resources.

## Database schemas

Seven new models: `Project`, `ProjectMember`, `ProjectActivity`, `ProjectLabel`, `ProjectStatus`,
`ProjectPriority`, `ProjectTemplate`. `Project` has unique compound indexes on `(workspaceId, key)`
and `(workspaceId, slug)` — both are scoped to a workspace, not global, so two different workspaces
can each have their own "WEB" project. `ProjectMember` has a unique compound index on
`(projectId, userId)`.

## Verification

Every endpoint was exercised against the real, running MongoDB Atlas-backed backend: full project
CRUD, template-based creation (label/status/priority seeding confirmed against the
`software_development` template), duplicate, archive/restore, favorite/pin toggles, member add with
rank-based escalation checks, ownership transfer, and — most importantly — the visibility-tiered
access model: a total outsider gets 404 on a private project, a workspace member with no project
membership still gets 404 on private but 200 (view-only, `myRole: null`) on internal, and that same
implicit viewer gets 403 attempting to edit. The frontend was verified with `tsc --noEmit`, `eslint`,
and a full `next build` all clean; every response shape the frontend's `project.service.ts` depends
on was cross-checked against the live curl output captured while verifying the backend, not just
against the source code they were written from.

**Not verified**: the actual rendered UI in a browser, for the same reason noted in
[phase-3-workspaces.md](./phase-3-workspaces.md) — no browser-automation tool is available in this
environment. Route-level smoke checks (every new page returns 200 with no embedded SSR error payload
after a clean dev-server restart) were run, but layout, the project switcher dropdown, the
label/status/priority inline managers, and the crop-and-upload flows were not visually confirmed.
Recommend a manual pass through Create → Dashboard → Members → Settings (each tab) → Duplicate →
Archive → Delete before treating this as fully done.
