# Phase 6 — Kanban Boards, Backlog & Drag-and-Drop

## Folder structure

### Backend (`backend/src/`)

```
constants/board.constants.ts          BOARD_TYPES/BOARD_VISIBILITIES/BOARD_ACTIVITY_ACTIONS
models/board.model.ts                 Board
models/boardColumn.model.ts           BoardColumn
models/boardIssuePosition.model.ts    BoardIssuePosition (column placement + rank)
models/boardFilter.model.ts           BoardFilter (saved filters)
models/boardActivity.model.ts         BoardActivity (human-sentence feed)
interfaces/board.interface.ts         DTOs: BoardDto, BoardColumnDto, BoardCardDto, BoardDataDto,
                                       BoardStatisticsDto, BoardActivityDto, BoardFilterDto
utils/lexorank.util.ts                Fractional-indexing rank strings for O(1) card reordering
utils/boardMapper.util.ts             Mongoose doc(s) → DTO, mirrors issueMapper.util.ts
repositories/board.repository.ts
repositories/boardColumn.repository.ts
repositories/boardIssuePosition.repository.ts
repositories/boardFilter.repository.ts
repositories/boardActivity.repository.ts
services/board.service.ts             Every board/column/drag/backlog/dashboard/filter/activity op
controllers/board.controller.ts
validators/board.validators.ts        Zod schemas
middlewares/boardAccess.middleware.ts requireBoardAccess/requireColumnAccess/requireBoardFilterAccess
routes/board.routes.ts                Mounted at /api/boards in routes/index.routes.ts
types/board.types.ts                  req.board Express.Request augmentation
```

### Frontend (`frontend/src/`)

```
types/board.types.ts                  Board/BoardColumn/BoardCard/BoardData/BoardStatistics/...
services/board.service.ts             boardApi — every /api/boards call
hooks/useBoard.ts, useBoardDashboard.ts, useBoardBacklog.ts,
      useBoardFilters.ts, useBoardActivity.ts, useBoardRealtime.ts
components/board/
  KanbanBoard.tsx                     One DndContext for both column-drag and card-drag
  BoardColumnComponent.tsx            Sortable column + droppable card container
  BoardCardComponent.tsx              Sortable card + non-sortable DragOverlay/preview twin
  QuickCreateCard.tsx                 Inline "+ Add issue"
  SwimlaneBoardView.tsx                Read-only grouped-band view (see Swimlanes below)
  BoardHeader.tsx, BoardToolbar.tsx, BoardFilterPanel.tsx
  BoardFormModal.tsx, ColumnFormModal.tsx
  BoardStatisticsPanel.tsx, BoardSummaryCard.tsx
app/(dashboard)/workspaces/[id]/projects/[projectId]/boards/
  page.tsx                            Boards List (+ Active/Archived tabs)
  [boardId]/page.tsx                  Kanban Board (the main surface)
  [boardId]/backlog/page.tsx
  [boardId]/dashboard/page.tsx
  [boardId]/settings/page.tsx         General info + column management + danger zone
  [boardId]/activity/page.tsx
```

## Boards are a fourth thing hanging off Project — not a fourth role system

Board access reuses Phase 4's `ProjectMember.role`/visibility model exactly like Issues did in
Phase 5 — there is still no separate Board membership collection. A board's own `visibility` field
(`project` | `private`) is a NARROWING on top of project access, not a parallel system:
`requireBoardAccess` first resolves the same visibility-tiered project access
`projectAccess.middleware.ts` defines, then additionally 404s a `private` board for anyone but its
owner. "Manage Members" from the spec's permission list has no board-level member CRUD as a result
— board access is entirely a function of project membership, which is the same reasoning Phase 5
gave for not building a fourth role system around Issues.

`board:manage` (create/edit/archive/delete a board, manage its columns, manage shared saved
filters) was a placeholder in `projectRoles.constants.ts` since Phase 4, filled in for real here —
same pattern as `issue:*` in Phase 5. A NEW, deliberately narrower permission,
**`board:move_issue`**, was added specifically for dragging cards: restructuring a board is a much
higher bar than triaging cards on it, so `board:move_issue` is granted down to `reporter` (everyone
who can create/comment on issues can also drag them between columns) while `board:manage` stays at
qa/developer/manager/owner.

## Columns map to the project's own `ProjectStatus` rows — no separate "default columns" list

The spec lists literal default columns (Backlog, Todo, In Progress, Review, Testing, Done), but
`ProjectStatus.category` (`constants/project.constants.ts`) was already annotated in Phase 4/5 as
driving "board column grouping once Boards (Phase 6) exist." Rather than inventing a second,
competing status concept, **creating a board auto-provisions one `BoardColumn` per the project's
existing `ProjectStatus` rows**, ordered by `ProjectStatus.order`, with `isDoneColumn` set from
`category === 'done'`. A project's own seeded statuses (Todo → In Progress → In Review → QA →
Blocked → Done → Closed → Cancelled) already produce a layout that matches the spec's literal list
closely (Review ≈ In Review, Testing ≈ QA) without a parallel hardcoded list to keep in sync. A
column's `statusIds` is an array (not a single id) so a team can later collapse several granular
statuses into one visual column; dragging a card into a column sets `Issue.statusId` to
`statusIds[0]` — the "primary" mapped status.

There is deliberately **no dedicated "Backlog" column** — see the next section.

## `BoardIssuePosition` unifies column placement AND backlog ordering in one model

One row per `(board, issue)` — `columnId: null` means the issue is in that board's Backlog, not a
separate model or a synthetic column. This means:

- An issue with **no row at all** for a board is ALSO backlog (see `board.service.ts#listBacklog`)
  — creating a new board on a project with existing issues never needs to backfill one row per
  issue up front.
- The first time an issue is dragged/moved anywhere on a board, its row is created or updated with a
  real `columnId` (or explicit `columnId: null` once its backlog position is first computed).
- One index (`{boardId, columnId, rank}`) serves both "cards in this column, in order" and
  "backlog, in order" queries — the same field, same comparison, same code path.

`rank` is a fractional-indexing string (`utils/lexorank.util.ts`, LexoRank-style, base-62 alphabet)
rather than an integer `order` — a column can hold hundreds of cards, and reordering one card must
only ever rewrite its own row, never renumber siblings. Mongo's default string sort and JS string
comparison agree on ordering since every character in the alphabet sorts in ASCII order. Board
**columns** (a handful per board, not hundreds) use a plain integer `order` instead — reordering
them is a full array reassignment via `boardColumnRepository.reorder`, which is simpler and
perfectly fine at that scale.

## Drag & Drop architecture — one `DndContext`, two draggable "types"

`dnd-kit` (`@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities`, newly added in this phase)
powers both column reordering and card dragging inside **one shared `DndContext`**
(`KanbanBoard.tsx`), distinguished via each draggable's `data.type` (`'column'` vs `'card'`) rather
than nested contexts. This is what lets a card be dropped onto an EMPTY column: a card's own
`SortableContext` has no drop target when it holds zero items, so each column body is ALSO
registered as its own `useDroppable` zone (`dropzone-${columnId}`), independent of the column's own
`useSortable` registration (`column-${columnId}`) used for column-reordering.

- **`onDragStart`** captures the active card for the floating `<DragOverlay>` preview
  (`BoardCardOverlay` — a plain, non-sortable twin of the live card, since the overlay renders
  outside the sortable list and must not register its own drag source).
- **`onDragOver`** live-reorders the LOCAL column state as the user drags across columns/cards —
  this is what makes the drop feel smooth (animated sorting, cross-column movement) instead of only
  snapping into place on release.
- **`onDragEnd`** computes the final `{issueIds, toColumnId, beforeIssueId}` and calls
  `PATCH /:id/move-issue`; on failure it just re-fetches the board (`onSettled`) to resync from
  server truth — matching this app's established "mutate, then refetch" convention rather than
  hand-patching the TanStack Query cache.
- **Multi-select drag**: `issueIds` is always an array (length 1 for an ordinary drag). If the
  dragged card is part of the current multi-selection, every selected id moves together in one
  API call; the live drag PREVIEW only shows the single card under the pointer (showing all
  selected cards visually following it is real added complexity that wasn't essential for
  correctness) — a refetch after drop reconciles everyone's final position.
- **Keyboard accessibility**: `KeyboardSensor` with `sortableKeyboardCoordinates` is wired
  alongside `PointerSensor`, so Tab/Space/Arrow-keys/Enter can reorder without a mouse.
- **Read-only boards** (a viewer without `board:move_issue`) render columns with NO `DndContext` at
  all, rather than a context whose drags always no-op — `KanbanBoard.tsx`'s `canMoveIssues` prop
  branches to a plain, non-interactive render.

One endpoint, `PATCH /:id/move-issue`, backs THREE routes (`move-issue`, `reorder-issues`,
`backlog/move`) — a same-column reorder, a cross-column move, and a backlog↔column move are all the
same underlying operation (place N issues into a bucket at a position); the three route names exist
because the spec lists them as separate endpoints, but `board.service.ts#moveIssues` is the one
implementation all three controllers call.

## Swimlanes are a read-only grouping view, not a second drag surface

The spec's five swimlane groupings (Assignee/Priority/Epic/Issue Type/Label) are implemented as
`SwimlaneBoardView.tsx` — Jira-style horizontal bands, rendered instead of the live
`KanbanBoard` when a swimlane mode is selected. This is deliberately **not** drag-and-drop enabled:
grouping cards by swimlane necessarily reshuffles their on-screen order away from their real
`rank` order, so treating a swimlane-grouped position as a drop target would silently compute the
wrong neighbor rank. Switching the swimlane selector back to "No swimlanes" returns to the live,
draggable `KanbanBoard`. Card density (Compact/Detailed/Large) and swimlane grouping are both
**client-side-only view preferences** — never persisted to the backend, matching how the Issues
list's table/list/compact view mode is a plain `useState`, not a stored field (see
`board.model.ts`'s doc comment).

## Board Views: List/Table are real, Calendar/Timeline stay explicit placeholders

"List"/"Table" board views reuse the already-loaded `BoardData` (no new endpoint) via
`SwimlaneBoardView` with swimlane forced to `'none'` and card density set to compact — a lightweight
flat rendering of the same cards, not Phase 5's `IssueTable`/`IssueListRows` (which require the
fuller `IssueListItemDto` shape a Kanban card DTO doesn't carry). Calendar/Timeline are rendered as
explicitly **disabled** options in the view switcher (`BoardToolbar.tsx`), matching the spec's own
"(Placeholder)" annotation — never silently omitted, never faked.

## Board Filters — Epic/Sprint are wired through the type, not the UI

`BoardFilterCriteria` includes `epicIds`/`sprintIds` fields for forward-compatibility (the same
"wire the field through now" reasoning Phase 5 used for `Issue.sprintId`), but `BoardFilterPanel.tsx`
does not render Epic/Sprint controls: Sprint has no data model at all until Phase 7, and Epic has no
dedicated "list this project's epics" query yet — rendering either would be a dropdown with no real
options. Assignee/Reporter/Status/Priority/Labels/Issue Type/Overdue are all implemented against
real data sources already loaded on the board page (project members, taxonomy). Filtering itself is
**client-side** over the already-fetched `BoardData` (`matchesCriteria` in the board page) rather
than a new server-side query parameter set — the board's total card count is bounded per column, so
filtering in memory is simpler than teaching the backend a combinatorial filter query, and it keeps
the drag-and-drop feature working against the same filtered view instantly with no round-trip.

## Board Statistics — Cycle Time and Lead Time are simplified, honestly

There is no dedicated status-transition log (only `IssueHistory`'s generic field diffs), so:

- **Lead time** = `completedAt − Issue.createdAt` — "time since the ticket was filed."
- **Cycle time** = `completedAt − BoardIssuePosition.createdAt` — "time since work entered THIS
  board's flow" (the moment the issue was first placed in a column).

Neither is "true" cycle time (time literally spent in an in-progress state), which this schema
can't compute without a dedicated transition-log model the spec's own DB-model list doesn't include.
Both are documented as proxies in `BoardStatisticsDto`'s doc comment rather than presented as exact.
`averageCompletionPerDay` is completed-issue count over a trailing 30-day window.

## Duplicate/Clone — copies column structure only, never card placements

Same consolidation Phase 5 used for Issue Duplicate/Clone/Copy: one endpoint
(`POST /:id/duplicate`), serving both spec verbs. A duplicated board starts as an empty template
with the same columns (name/color/statusIds/wipLimit) — copying live card placements too would make
"duplicate" behave more like "fork a snapshot," which isn't what a reusable board template needs.

## WIP limits warn, they don't block

A column's `wipLimit` is surfaced (count vs. limit shown in the column header, styled as a warning
once exceeded) but moving a card into an over-limit column is never rejected — matching the common
default in Jira/Trello-style tools (a hard block is a stricter opt-in most teams don't want by
default, and this phase doesn't add a per-board "strict WIP" setting).

## Additions beyond the spec's literal endpoint list

- `GET/POST /:id/filters`, `PATCH/DELETE /filters/:id` — Saved Filters and "Manage Filters" from the
  spec's own feature list can't exist without them.
- `GET /:id/activity` — Board Activity is an explicit spec page/UI section with no listed endpoint,
  same gap Phase 5 documented for Issue Activity/History.

## Additive-only changes to Phases 1–5 files

- `constants/projectRoles.constants.ts` — added `board:move_issue` to `PROJECT_PERMISSIONS` and
  backfilled `PROJECT_ROLE_PERMISSIONS` for every role (mirrors how `issue:*` was filled in during
  Phase 5); `board:manage` itself was already a Phase 4 placeholder, now actually enforced.
  Frontend's `types/project.types.ts` mirrors the same addition.
- `repositories/issueChecklist.repository.ts` — added `aggregateProgressForIssues` (batched
  checklist done/total lookup across many issues in one query) so Kanban cards can show "Checklist
  Progress" without an N+1 query per card. No existing method changed.
- `repositories/issue.repository.ts` — added `findManyByIds` and `listBacklogCandidates`, both new,
  bounded (no cursor) queries a Kanban board/backlog fetch needs. No existing method changed.
- `services/issue.service.ts#remove` — added one line,
  `boardIssuePositionRepository.deleteAllForIssue(issueId)`, to the existing cascade-delete
  `Promise.all`. This is the one necessary exception to "don't modify previous phases": Phase 5's
  hard-delete already promises every child collection is cascade-deleted, and `BoardIssuePosition`
  is a new child collection (keyed by `issueId`) Phase 5 couldn't have known about. Leaving it out
  would silently orphan position rows referencing a deleted issue forever.
- `app.ts` — added the same side-effect import (`import '@/types/board.types'`) Phases 3–5 each
  needed for their own `Express.Request` augmentation to register under `ts-node`'s dev server (see
  `backend/CLAUDE.md`'s "Express 5 + ts-node gotcha" note — this is a repeated, expected pattern,
  not a new one).

## API endpoints

```
POST   /api/boards                            GET    /api/boards
GET    /api/boards/:id                          PATCH  /api/boards/:id
DELETE /api/boards/:id                          POST   /api/boards/:id/archive
POST   /api/boards/:id/restore                  POST   /api/boards/:id/duplicate
POST   /api/boards/:id/favorite                 POST   /api/boards/:id/pin
GET    /api/boards/:id/dashboard

POST   /api/boards/:id/columns                  PATCH  /api/boards/columns/:id
DELETE /api/boards/columns/:id                  PATCH  /api/boards/:id/reorder-columns

PATCH  /api/boards/:id/move-issue                PATCH  /api/boards/:id/reorder-issues
GET    /api/boards/:id/backlog                   POST   /api/boards/:id/backlog/move

GET    /api/boards/:id/filters                   POST   /api/boards/:id/filters
PATCH  /api/boards/filters/:id                    DELETE /api/boards/filters/:id

GET    /api/boards/:id/activity
```

`GET /api/boards/:id` returns the FULL Kanban data (`{board, columns: [{...column, cards}]}`) in one
request — the spec's literal endpoint list has no separate "board data" endpoint, so the Board page
needs exactly this one call to render.

## Database schemas

- **Board** — `workspaceId`, `projectId`, `name`, `description`, `icon`, `color`, `type`
  (kanban/scrum/personal/team), `visibility` (project/private), `ownerId`, `isArchived`/`archivedAt`,
  `favoritedByUserIds`/`pinnedByUserIds` (per-user preference arrays, mirroring
  `ProjectMember.isFavorite`/`isPinned`'s semantics without a board membership row to hang a boolean
  off), timestamps.
- **BoardColumn** — `boardId`, `projectId`, `name`, `color`, `icon`, `order`, `wipLimit`,
  `statusIds[]` (ref `ProjectStatus`), `isDoneColumn`, `isArchived`, timestamps.
- **BoardIssuePosition** — `boardId`, `columnId` (nullable = backlog), `issueId`, `rank` (string),
  timestamps. Unique on `{boardId, issueId}`.
- **BoardFilter** — `boardId`, `userId`, `name`, `criteria` (Mixed), `isShared`, timestamps.
- **BoardActivity** — `boardId`, `actorUserId`, `action` (closed enum), `metadata` (Mixed),
  `createdAt`.

## Real-time

No dedicated Board room — every board event (`board:created/updated/archived/restored/deleted`,
`board:column_created/updated/deleted`, `board:columns_reordered`, `board:issue_moved`) is emitted to
the SAME `project:${projectId}` room Issues' real-time layer already uses (a board is just a view
over one project's issues). `useBoardRealtime(projectId, boardId)` joins that room directly and
invalidates the board/board-dashboard/board-backlog/board-activity query keys on any event.

## Verification

Backend: `tsc --noEmit` and `tsc && tsc-alias` (build) both clean under Node 20; live smoke-tested
against the running dev server (`GET /api/boards` correctly 401s instead of 404ing, confirming the
router registered). Frontend: `tsc --noEmit` clean; the dev server itself was not started this
session (Next.js 15 requires Node ≥18.18, unavailable in this shell — see `frontend/CLAUDE.md`), so
this phase has NOT been exercised in a live browser. Manually driving the drag-and-drop flow (a
mouse-only interaction `tsc` can't verify) is the top priority before treating this phase as fully
verified.
