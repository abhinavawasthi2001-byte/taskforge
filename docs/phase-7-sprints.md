# Phase 7 — Sprints, Agile Planning & Release Management

## Folder structure

### Backend (`backend/src/`)

```
constants/sprint.constants.ts          SPRINT_STATUSES, RETROSPECTIVE_ITEM_CATEGORIES,
                                        RELEASE_STATUSES, SPRINT_ACTIVITY_ACTIONS
models/sprint.model.ts                 Sprint (boardId required — Board → Backlog → Sprint)
models/sprintIssue.model.ts            SprintIssue (timestamped membership + commit-time snapshot)
models/sprintGoal.model.ts             SprintGoal (the spec's "Multiple Goals" checklist)
models/sprintVelocity.model.ts         SprintVelocity (write-once historical snapshot)
models/sprintRetrospective.model.ts    SprintRetrospective (embedded RetrospectiveItem[])
models/sprintStandup.model.ts          SprintStandup (one row per user per day per sprint)
models/sprintActivity.model.ts         SprintActivity (human-sentence feed, mirrors BoardActivity)
models/release.model.ts                Release
models/releaseNote.model.ts            ReleaseNote (1:1, TipTap content — mirrors Issue.description)
models/releaseIssue.model.ts           ReleaseIssue ("Attach Issues" join)
models/version.model.ts                Version (per-project Fix/Affected Version taxonomy)
interfaces/sprint.interface.ts         SprintDto, SprintPlanningDataDto, SprintDashboardDto,
                                        BurndownDto, BurnupDto, SprintVelocityDto,
                                        SprintRetrospectiveDto, SprintStandupDto, ...
interfaces/release.interface.ts        ReleaseDto, ReleaseNoteDto, ReleaseDetailDto, VersionDto
utils/sprintMapper.util.ts             Mongoose doc(s) → DTO, mirrors boardMapper.util.ts
utils/releaseMapper.util.ts
repositories/sprint.repository.ts, sprintIssue.repository.ts, sprintGoal.repository.ts,
             sprintVelocity.repository.ts, sprintRetrospective.repository.ts,
             sprintStandup.repository.ts, sprintActivity.repository.ts,
             release.repository.ts, releaseNote.repository.ts, releaseIssue.repository.ts,
             version.repository.ts
services/sprint.service.ts             Full lifecycle + planning + dashboard + burndown/burnup +
                                        velocity + goals + retrospective + standup
services/release.service.ts            Release CRUD + notes + attached issues
services/version.service.ts            Version CRUD (structurally identical to ProjectLabel's)
controllers/sprint.controller.ts, release.controller.ts, version.controller.ts
validators/sprint.validators.ts, release.validators.ts
                                        (Version schemas live in validators/project.schemas.ts
                                        alongside Label/Status/Priority — see below)
middlewares/sprintAccess.middleware.ts requireSprintAccess/requireBoardAccessForSprintCreate|List/
                                        requireSprintGoalAccess
middlewares/releaseAccess.middleware.ts requireReleaseAccess/requireProjectAccessForReleaseCreate|List
routes/sprint.routes.ts                Mounted at /api/sprints in routes/index.routes.ts
routes/release.routes.ts               Mounted at /api/releases in routes/index.routes.ts
                                        (Version routes live in routes/project.routes.ts, nested
                                        under /api/projects/:id/versions — see below)
types/sprint.types.ts, release.types.ts req.sprint / req.release Express.Request augmentations
```

### Frontend (`frontend/src/`)

```
types/sprint.types.ts                  Sprint/SprintGoal/SprintPlanningData/SprintDashboard/
                                        Burndown/Burnup/SprintVelocity/SprintRetrospective/...
types/release.types.ts                 Release/ReleaseNote/ReleaseDetail
types/project.types.ts                 + ProjectVersion (added alongside ProjectLabel/ProjectPriority)
services/sprint.service.ts             sprintApi — every /api/sprints call
services/release.service.ts            releaseApi — every /api/releases call
services/project.service.ts            + listVersions/createVersion/updateVersion/deleteVersion
hooks/useSprint.ts, useSprints.ts, useSprintPlanning.ts, useSprintDashboard.ts,
      useSprintBurndown.ts, useSprintBurnup.ts, useSprintVelocity.ts, useSprintGoals.ts,
      useSprintRetrospective.ts, useSprintStandups.ts, useSprintActivity.ts, useSprintRealtime.ts
hooks/useRelease.ts, useReleases.ts, useProjectVersions.ts
components/sprint/
  SprintStatusBadge.tsx, SprintSummaryCard.tsx, SprintHeader.tsx, SprintFormModal.tsx
  CapacityMeter.tsx, BurndownChart.tsx, BurnupChart.tsx, VelocityChart.tsx (recharts)
  SprintGoalsList.tsx, RetrospectiveBoard.tsx, StandupPanel.tsx
components/release/
  ReleaseStatusBadge.tsx, ReleaseSummaryCard.tsx, ReleaseFormModal.tsx
app/(dashboard)/workspaces/[id]/projects/[projectId]/boards/[boardId]/sprints/
  page.tsx                             Sprint List (+ Active/Archived tabs)
  [sprintId]/page.tsx                  Active Sprint Board (reuses KanbanBoard, filtered)
  [sprintId]/planning/page.tsx         Planning (backlog ↔ sprint, capacity, goals)
  [sprintId]/dashboard/page.tsx        Progress, burndown/burnup/velocity, blocked, activity
  [sprintId]/retrospective/page.tsx
  [sprintId]/standup/page.tsx
app/(dashboard)/workspaces/[id]/projects/[projectId]/releases/
  page.tsx                             Release List
  [releaseId]/page.tsx                 Info / Release Notes / Attached Issues tabs
app/(dashboard)/workspaces/[id]/projects/[projectId]/settings/page.tsx
                                        + "Versions" tab (alongside Labels/Statuses/Priorities)
```

## Sprints are Board-scoped, not Project-scoped — no fourth role system

The spec's own hierarchy diagram is `Workspace → Project → Board → Sprint → Issues → Release`.
`Sprint.boardId` is **required** — Phase 6 already gave `Board.type` a `'scrum'` value specifically
so a Scrum board would have somewhere to attach its sprints once this phase existed. This means
there is no project-wide "all sprints" list; you pick a board first (exactly like Backlog/Dashboard
already do), then see that board's own sprints. Access is `requireSprintAccess` resolving
sprint → board → project and applying Phase 4/6's same visibility-tiered rule
(`assertBoardVisibility` — a `private` board's sprints are as hidden as the board itself). There is
still no fourth independent role system: `sprint:manage` (filled in for real here, was a Phase 4/6
placeholder) gates the full lifecycle — create/edit/delete/archive/duplicate/start/complete/reopen/
cancel — plus Release/Version management and configuring a Retrospective's anonymity. A NEW,
deliberately narrower **`sprint:plan`** permission gates only moving issues between the backlog and
a sprint during planning — mirrors `board:move_issue`'s exact reasoning, granted down to `reporter`.
Participating in a Retrospective (adding/voting on items) or submitting a daily Standup entry needs
no permission beyond ordinary project membership (`project:view`) at all — these are personal status
updates, not structural changes.

## `Issue.sprintId` (current pointer) vs `SprintIssue` (timestamped history) — the same split Phase 6 used

`Issue.sprintId` was already a field since Phase 5 (`null` until Phase 7 existed) — it's now wired
with `ref: 'Sprint'` and is kept in sync as a fast "which sprint is this issue in RIGHT NOW" pointer
by `sprint.service.ts`. The authoritative, timestamped membership history — when an issue was
added/removed, and its **story points AT THE MOMENT the sprint started** — lives in the separate
`SprintIssue` model. This is the exact "denormalized current-state FK + separate history log" split
Phase 6 used for `Issue.statusId` vs `BoardIssuePosition`. `SprintIssue` rows are upserted (not
re-inserted) on re-add after a removal — a documented simplification, since this app has no
requirement to distinguish "removed then re-added twice" from "removed then re-added once," only
current membership plus the single commit-time snapshot matter for burndown/velocity.

`committedAtStart`/`storyPointsAtCommit` are stamped exactly ONCE, when `POST /:id/start` runs. A
later edit to an issue's story points must NOT retroactively rewrite the burndown's committed-scope
baseline — exactly why this is a snapshot copy rather than a live join to `Issue.storyPoints`. The
model also enforces "only one active sprint per board" at the DB level via a **partial unique index**
(`{boardId, status}` unique where `status: 'active'`) backing the same check
`sprint.service.ts#start` makes at the application layer first.

## Sprint Planning reuses `BoardCard`/`BoardCardOverlay` verbatim — no second card shape, no second drag surface

A Sprint Planning card needs exactly the same fields a Kanban card does (key/title/type/status/
priority/labels/assignee/points/dates/checklist/attachment/comment/watcher counts), so
`SprintPlanningDataDto.backlogIssues`/`sprintIssues` are typed as `BoardCardDto[]` directly — imported
from `board.interface.ts`, not redefined. On the frontend, the Planning page's two columns
(Backlog / This Sprint) render each card via `BoardCardOverlay` with `interactive` (the same
non-sortable, click-to-open rendering `SwimlaneBoardView` already uses), with an explicit **Add** /
**Remove** button overlaid rather than a `@dnd-kit` drag surface. This is a deliberate, honest scope
decision: `KanbanBoard`'s `DndContext` is scoped to one board's own columns; stretching drag-and-drop
across two independent lists on a separate page would duplicate that machinery for marginal UX
benefit over an explicit button, and mirrors the Board Backlog page's own click-based move action
rather than inventing a second drag-and-drop implementation.

## The Active Sprint Board is the SAME Kanban board, pre-filtered — not a parallel board

"Sprint board integration with the existing Kanban board" is implemented by fetching the board's full
`BoardData` (`useBoard(boardId)`) and filtering each column's `cards` down to
`card.sprintId === sprintId` before handing the result to the exact same `KanbanBoard` component
Phase 6 built — same drag-and-drop, same `moveIssue`/`reorderIssues` calls against the real board API
(unaffected by the client-side filter). Cards not in this sprint simply aren't rendered here rather
than living in a second data model or a second drag implementation. Column management (add/edit/
delete columns) is disabled on this filtered view (`canManageBoard={false}`) since restructuring the
board doesn't belong on a single sprint's page — that stays on the board's own Settings page.

## Sprint lifecycle — start/complete/reopen/cancel

- **`start`**: requires `startDate`/`endDate` already set (often committed later than sprint
  creation — Jira's own UX), requires `status: 'planning'`, and requires no OTHER active sprint on
  the same board (checked at the application layer, backed by the model's own partial unique index).
  Stamps every current member's `storyPointsAtCommit` snapshot.
- **`complete`**: writes a `SprintVelocity` row ONCE (committed vs. completed points/issue counts) —
  a stable historical snapshot, same reasoning `BoardActivity`/`IssueHistory` already established for
  snapshotting a display value at write time rather than re-deriving it later. Any issue still
  incomplete has its `sprintId` cleared and its `SprintIssue` row marked removed — it returns to the
  backlog, matching Jira's own default "move incomplete issues to backlog" behavior. This app has no
  "move to a specific next sprint" picker; a re-added issue is added to a new sprint from the Backlog
  afterward like any other planning action.
- **`reopen`**: only valid from `completed`, sets `status` back to `active`. Reopening does **not**
  restore issues that were moved to the backlog on completion — a documented simplification, the same
  posture as a deleted board column's cards not being auto-restored by any later action.
- **`cancel`**: sets `status: 'cancelled'` and `cancelledAt`; issues are left exactly where they are.

## Velocity, Burndown, Burnup — reconstructed on read, never a separate day-by-day snapshot table

- **Velocity** (`SprintVelocityDto`) combines the CURRENT sprint's live committed/completed points
  (only shown while `planning`/`active`) with the historical trend from `SprintVelocity` rows across
  the board's completed sprints. `averageVelocity` is the mean of ALL available history;
  `forecastVelocity` is the mean of the most recent 3 completed sprints — a simple, honest forecast,
  never a fitted/regression model.
- **Burndown** (`BurndownDto`) reconstructs remaining-points-per-day from the committed `SprintIssue`
  snapshot (`storyPointsAtCommit`) plus `Issue.completedAt` (when each point was "burned"). No
  separate day-by-day snapshot table is kept — the whole curve is derived on read, the same
  trade-off `board.service.ts#getDashboard` already makes for cycle/lead time. `idealRemaining` is a
  straight linear line from total committed points to zero across the sprint's day count.
- **Burnup** (`BurnupDto`) is burndown's complement — completed points climbing toward committed
  scope, plus a **scope line** that steps upward whenever an issue is added mid-sprint (using each
  membership row's `addedAt`), so scope creep is visible rather than hidden inside a single burndown
  number.

Both charts return an empty point list until the sprint has BOTH a `startDate` and `endDate` set —
there's no meaningful day-axis before that, and the frontend shows an explicit empty state rather
than rendering a misleading flat line.

## Retrospective — one per sprint, anonymous mode hides display only

`SprintRetrospective` is 1:1 per sprint (unique index on `sprintId`), created lazily the first time
anyone opens the tab or adds an item. Items are embedded subdocuments (like `IssueChecklist`'s items)
rather than their own collection, since they're always fetched/rendered together with their parent
and never independently paginated. `isAnonymous` **only suppresses `author` in the DTO** the frontend
receives — the `authorId` field itself is always stored (a manager may still need it for moderation),
matching the same "store fully, redact at the mapper layer" pattern used elsewhere in this app.
`voterIds` doubles as both the vote count and the requesting user's own "have I voted" check with no
separate tally field. Toggling `isAnonymous` requires `sprint:manage`; adding/voting/marking an
action item done requires only project membership.

## Daily Standup — the "Auto Generated Summary" is REAL, computed data, never fabricated

`GET /:id/standups/suggest` returns a draft built from the requesting user's OWN recent issue
activity in this sprint: "Yesterday" lists issues assigned to them completed since their last
standup entry; "Today" lists issues still assigned to them and still open. This is a genuinely
computed summary the user can edit or discard freely — consistent with this app's established
honest-data principle (no fabricated or LLM-generated text standing in for real state, the same
posture Phase 6's board statistics took toward cycle-time). `SprintStandup` is one row per user per
calendar day per sprint (`date` truncated to UTC midnight at write time so the unique index is exact,
not a range query), upserted on resubmission rather than accumulating duplicates for the same day.

## Release Management — a project-scoped shippable milestone, NOT tied to a single board

A `Release` belongs to a Project (not a Board or Sprint) — a release typically ships work gathered
across several boards/sprints. Issues attach to it via a separate `ReleaseIssue` join model, the same
"keep an N:M relationship out of the Issue schema" preference Phase 6 established for
`BoardIssuePosition` and this phase's own `SprintIssue`. This is deliberately **not** implemented by
repurposing `Issue.fixVersion` (Phase 5's untouched free-text field) — an issue can be attached to a
release without that legacy field ever being set, and vice versa; the two coexist rather than one
replacing the other. `Release.version` is a free-form string (e.g. `"2026.07-hotfix"`), deliberately
NOT validated as strict semver, since real-world release names don't always fit that mold.
`ReleaseNote` is a 1:1 companion split out from `Release` itself (same reasoning Phase 5 split
`Issue.description` conceptually from the issue's own profile fields) and reuses Phase 5's
TipTap-JSON-plus-plain-text-extraction convention (`content`/`contentText`) exactly, rendered via the
same `RichTextEditor` component Issues already use.

## Version Management — structurally identical to `ProjectLabel`, an independent taxonomy

`Version` is a per-project "Fix Version"/"Affected Version" list — structurally identical to Phase
4's `ProjectLabel`/`ProjectPriority` (a customizable per-project list with a name/color/order shape),
so it's nested under `/api/projects/:id/versions` and surfaced as a new "Versions" tab in Project
Settings alongside Labels/Statuses/Priorities, gated by the same `settings:manage` permission —
**not** a new top-level page. It is deliberately NOT wired as a type-changing migration of
`Issue.version`/`Issue.fixVersion` (Phase 5's free-text fields) — changing those fields' type would
be a breaking schema migration of a previous phase, which the spec explicitly forbids. Instead,
`Version` is a new, independent list the frontend can autocomplete those free-text fields against;
`VersionDto.issueCount` is computed via a case-insensitive regex match against `Issue.version`/
`Issue.fixVersion` at read time (see `issueRepository.countByVersionName`) since there is no hard FK
from `Issue` to `Version`. A `Version` MAY optionally reference a `Release` (`releaseId`) once that
version ships.

## Additions beyond the spec's literal endpoint list

- `GET /:id/planning` — Sprint Planning's combined backlog+sprint+capacity fetch has no single listed
  endpoint; without it the Planning page would need three separate round-trips.
- `GET /:id/standups/suggest` — the "Auto Generated Summary" feature requires a real endpoint to
  compute it from; the spec names the feature but not its endpoint.
- `GET /releases/:id/note`, `PUT /releases/:id/note` — Release Notes as a first-class TipTap document
  needs its own read/write pair, same gap Phase 5 documented for Issue descriptions.
- `GET /api/projects/:id/versions` — a Versions LIST endpoint (the spec's own literal list, mirroring
  Labels/Statuses/Priorities, only gave POST/PATCH/DELETE) — a management UI can't work without one.

## Additive-only changes to Phases 1–6 files

- `constants/projectRoles.constants.ts` — added `sprint:plan` to `PROJECT_PERMISSIONS` and backfilled
  `PROJECT_ROLE_PERMISSIONS` for manager/developer/qa/reporter (mirrors how `board:move_issue` was
  added in Phase 6); `sprint:manage` itself was already a Phase 4 placeholder, now actually enforced.
  Frontend's `types/project.types.ts` mirrors the same addition.
- `models/issue.model.ts` — `sprintId`'s schema definition gained `ref: 'Sprint'` (the field itself
  has existed since Phase 5, always `null` until this phase gave it something to point at). Doc
  comment updated to describe the current-pointer/history-log split.
- `repositories/issue.repository.ts` — added `countByVersionName` (a new, bounded regex-match count
  Version's `issueCount` needs) and `sprintId` was already a supported `ListIssuesFilter` field from
  Phase 5. No existing method changed.
- `services/issue.service.ts#remove` — added two lines, `sprintIssueRepository.deleteAllForIssue`
  and `releaseIssueRepository.deleteAllForIssue`, to the existing cascade-delete `Promise.all` —
  the same one necessary, minimal exception to "don't modify previous phases" Phase 6 already used
  for `boardIssuePositionRepository.deleteAllForIssue`. Both are new child collections (keyed by
  `issueId`) Phase 5 couldn't have known about; leaving them out would silently orphan rows
  referencing a deleted issue forever.
- `services/board.service.ts#remove` — added `sprintService.deleteAllForBoard(boardId)` to the
  existing cascade-delete `Promise.all` — a deleted (Scrum) board must not leave any of its sprints,
  or their goals/retrospective/standups/velocity history, behind; member issues fall back to the
  backlog exactly like a single sprint deletion does. Same "necessary, minimal touch" posture as the
  `issue.service.ts` changes above.
- `routes/project.routes.ts` — added the four Version routes (nested under `/:id/versions`, same
  shape as the existing Labels/Statuses/Priorities blocks) and their `versionController`/validator
  imports. No existing route changed.
- `app.ts` — added the same side-effect imports (`import '@/types/sprint.types'`,
  `import '@/types/release.types'`) every phase needs for its own `Express.Request` augmentation to
  register under `ts-node`'s dev server (see `backend/CLAUDE.md`'s "Express 5 + ts-node gotcha" —
  a repeated, expected pattern, not a new one).
- `components/board/BoardHeader.tsx` — added a `'sprints'` entry to the board's own tab nav
  (alongside Board/Backlog/Dashboard/Activity/Settings), since Sprints now genuinely live one level
  below a Board and need a real entry point from it.
- `components/layout/Sidebar.tsx` — the "Sprints" nav item, previously a dead link to the static
  `/sprints` placeholder, now falls back to the SAME Boards-list href Boards itself uses when no
  project/board is active (pick a board, then use its own "Sprints" tab) — mirroring the existing
  "fall back sensibly" pattern exactly. A new "Releases" nav item was added using the Projects-list
  fallback (Releases are project-scoped, like Boards, not board-scoped).

## API endpoints

```
POST   /api/sprints                              GET    /api/sprints
GET    /api/sprints/:id                            PATCH  /api/sprints/:id
DELETE /api/sprints/:id                            POST   /api/sprints/:id/archive
POST   /api/sprints/:id/restore                    POST   /api/sprints/:id/duplicate
POST   /api/sprints/:id/start                      POST   /api/sprints/:id/complete
POST   /api/sprints/:id/reopen                      POST   /api/sprints/:id/cancel

GET    /api/sprints/:id/planning                    POST   /api/sprints/:id/issues
DELETE /api/sprints/:id/issues/:issueId

GET    /api/sprints/:id/dashboard                   GET    /api/sprints/:id/burndown
GET    /api/sprints/:id/burnup                      GET    /api/sprints/:id/velocity
GET    /api/sprints/:id/activity

GET    /api/sprints/:id/goals                       POST   /api/sprints/:id/goals
PATCH  /api/sprints/goals/:id                        DELETE /api/sprints/goals/:id

GET    /api/sprints/:id/retrospective                PATCH  /api/sprints/:id/retrospective
POST   /api/sprints/:id/retrospective/items          DELETE /api/sprints/:id/retrospective/items/:itemId
PATCH  /api/sprints/:id/retrospective/items/:itemId/action-done
POST   /api/sprints/:id/retrospective/items/:itemId/vote

GET    /api/sprints/:id/standups                    POST   /api/sprints/:id/standups
GET    /api/sprints/:id/standups/suggest

POST   /api/releases                                GET    /api/releases
GET    /api/releases/:id                             PATCH  /api/releases/:id
DELETE /api/releases/:id
GET    /api/releases/:id/note                        PUT    /api/releases/:id/note
POST   /api/releases/:id/issues                      DELETE /api/releases/:id/issues/:issueId

GET    /api/projects/:id/versions                    POST   /api/projects/:id/versions
PATCH  /api/projects/:id/versions/:versionId          DELETE /api/projects/:id/versions/:versionId
```

`GET /api/sprints/:id/planning` returns the combined `{sprint, backlogIssues, sprintIssues, capacity}`
in one request — the Planning page needs exactly this one call. `GET /api/releases/:id` similarly
returns `{release, note, issues}` in one request for the Release Details page.

## Database schemas

- **Sprint** — `workspaceId`, `projectId`, `boardId` (required), `name`, `goal`, `description`,
  `startDate`/`endDate` (nullable), `status` (planning/active/completed/cancelled),
  `storyPointCapacity`, `workingDays`, `order`, `isArchived`/`archivedAt`, `completedAt`,
  `cancelledAt`, `createdBy`, timestamps. Partial unique index `{boardId, status}` where
  `status: 'active'`.
- **SprintIssue** — `sprintId`, `issueId`, `projectId`, `addedAt`, `removedAt` (nullable),
  `committedAtStart`, `storyPointsAtCommit`, timestamps. Unique on `{sprintId, issueId}`.
- **SprintGoal** — `sprintId`, `text`, `isCompleted`, `order`, timestamps.
- **SprintVelocity** — `sprintId` (unique), `projectId`, `boardId`, `committedPoints`,
  `completedPoints`, `committedIssueCount`, `completedIssueCount`, `completedAt`, timestamps.
- **SprintRetrospective** — `sprintId` (unique), `projectId`, `isAnonymous`,
  `items: [{category, text, authorId, isActionDone, voterIds[], createdAt}]`, `createdBy`,
  timestamps.
- **SprintStandup** — `sprintId`, `projectId`, `userId`, `date`, `yesterday`, `today`, `blockers`,
  timestamps. Unique on `{sprintId, userId, date}`.
- **SprintActivity** — `sprintId`, `actorUserId`, `action` (closed enum), `metadata` (Mixed),
  `createdAt`.
- **Release** — `workspaceId`, `projectId`, `name`, `version`, `description`, `targetDate`,
  `releasedAt`, `status` (upcoming/released/cancelled), `createdBy`, timestamps.
- **ReleaseNote** — `releaseId` (unique), `content` (Mixed, TipTap JSON), `contentText`,
  `isPublished`, `publishedAt`, timestamps.
- **ReleaseIssue** — `releaseId`, `issueId`, `projectId`, `addedAt`, timestamps. Unique on
  `{releaseId, issueId}`.
- **Version** — `projectId`, `name`, `description`, `releaseId` (nullable), `isReleased`,
  `releaseDate`, `order`, timestamps. Unique on `{projectId, name}`.

## Real-time

No dedicated Sprint or Release room — every sprint event (`sprint:created/updated/archived/restored/
deleted/started/completed/reopened/cancelled`, `sprint:issue_added/removed`,
`sprint:goal_added/updated/removed`, `sprint:retro_item_added`, `sprint:standup_submitted`) is
emitted to the SAME `project:${projectId}` room Boards/Issues already use. `useSprintRealtime(
projectId, sprintId)` joins that room directly and invalidates every sprint-scoped query key
(`sprint`, `sprint-planning`, `sprint-dashboard`, `sprint-burndown`, `sprint-burnup`,
`sprint-velocity`, `sprint-goals`, `sprint-retrospective`, `sprint-standups`, `sprint-activity`) on
any event, mirroring `useBoardRealtime` exactly. Releases have no real-time hook of their own in
this phase — a Release Details page is a low-concurrency surface (typically edited by one release
manager at a time) where a manual refresh is an acceptable trade-off, same posture Phase 4 took
toward several of its own lower-traffic settings pages.

## Verification

Backend: `tsc --noEmit`, `tsc && tsc-alias` (build), and `eslint .` (run under `nvm use 20` — the
default Node 16 in this shell can't run this repo's flat ESLint config, a pre-existing environment
quirk unrelated to this phase) all clean. Frontend: `tsc --noEmit` clean under the default Node in
this shell; `eslint` could not be run here due to the same Node-version/flat-config incompatibility
(also pre-existing, also not specific to this phase's code) — this should be re-run in an environment
with Node ≥20 before merging. The frontend dev server was not started this session (per this
session's own constraint that only the user runs it), so this phase has **not** been exercised in a
live browser — manually driving Start/Complete Sprint, Retrospective voting, and the Sprint Board's
drag-and-drop (filtered-card correctness in particular) is the top priority before treating this
phase as fully verified.
