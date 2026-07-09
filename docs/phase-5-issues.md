# Phase 5 — Issue Management (Core)

The heart of TaskForge: every issue, its full lifecycle, and everything that hangs off it —
comments, attachments, checklists, time tracking, relations, watchers, activity, and audit
history — plus a real-time layer (Socket.IO) and a TipTap rich-text editor shared by
descriptions and comments.

## Folder structure

### Backend (`backend/src/`)

```
constants/
  issue.constants.ts          # relation types + inverses, time-log types, severity/reproducibility
                               # option lists, attachment mime allowlist, audited-fields list
models/
  counter.model.ts            # generic atomic sequence generator (issue key numbering)
  issue.model.ts               issueComment.model.ts       issueAttachment.model.ts
  issueWatcher.model.ts        issueRelation.model.ts      issueChecklist.model.ts
  issueTimeLog.model.ts        issueActivity.model.ts      issueHistory.model.ts
repositories/
  counter.repository.ts       issue.repository.ts          issueComment.repository.ts
  issueAttachment.repository.ts   issueWatcher.repository.ts   issueRelation.repository.ts
  issueChecklist.repository.ts    issueTimeLog.repository.ts   issueActivity.repository.ts
  issueHistory.repository.ts
middlewares/
  issueAccess.middleware.ts   # visibility-tiered access resolved from a flat /api/issues path
                               # (requireIssueAccess, requireProjectAccessForIssueCreate,
                               # requireWorkspaceAccessForIssueList, requireCommentAccess,
                               # requireChecklistAccess, requireAttachmentAccess, stats variant)
interfaces/issue.interface.ts # every DTO shape
utils/issueMapper.util.ts     # model → DTO
validators/issue.validators.ts
services/
  issue.service.ts            # create/get/list/update/archive/restore/remove/duplicate/move/
                               # convertType/merge — the core state machine
  issueComment.service.ts      issueAttachment.service.ts   issueWatcher.service.ts
  issueRelation.service.ts     issueChecklist.service.ts    issueTimeLog.service.ts
  issueActivity.service.ts    # thin read-only wrapper for GET activity/history
  issueBulk.service.ts        # bulk assign/status/priority/labels/archive/delete/move/duplicate
controllers/  (one per service above, 1:1)
routes/issue.routes.ts        # every endpoint, mounted at /api/issues
socket/socketManager.ts       # Socket.IO server: JWT handshake auth, room join/leave, presence/typing
```

### Frontend (`frontend/src/`)

```
types/issue.types.ts          # mirrors every backend DTO by hand
validators/issue.schemas.ts   # Zod schemas for the (few) forms that use react-hook-form
services/issue.service.ts     # issueApi — every /api/issues call
services/socket/socketClient.ts  # shared Socket.IO client singleton
hooks/
  useIssues.ts  useIssue.ts  useIssueStats.ts  useIssueComments.ts  useIssueAttachments.ts
  useIssueWatchers.ts  useIssueChecklists.ts  useIssueTimeLogs.ts  useIssueActivity.ts
  useIssueRelations.ts  useIssueSubtasks.ts  useProjectTaxonomy.ts (statuses+priorities+labels→Maps)
  useIssueRealtime.ts  useProjectIssuesRealtime.ts  useIssueKeyboardShortcuts.ts
components/richtext/
  RichTextEditor.tsx  RichTextContent.tsx  RichTextToolbar.tsx  EmojiPicker.tsx  mentionSuggestion.tsx
components/issue/
  IssueTypeBadge.tsx  UserAvatar.tsx  IssueTable.tsx  IssueListRows.tsx  IssueFilterBar.tsx
  BulkActionsBar.tsx  IssuesListView.tsx  IssuePickerSelect.tsx  IssueDetailHeader.tsx
  IssueSidebarFields.tsx  CommentThread.tsx  ChecklistPanel.tsx  TimeTrackingPanel.tsx
  AttachmentPanel.tsx  WatchersPanel.tsx  RelationsPanel.tsx  SubtasksPanel.tsx
  IssueActivityTimeline.tsx  IssueHistoryTimeline.tsx  GlobalIssueSearchModal.tsx
app/(dashboard)/workspaces/[id]/issues/page.tsx                          # workspace-wide "My Issues"
app/(dashboard)/workspaces/[id]/projects/[projectId]/issues/page.tsx     # one project's issues
app/(dashboard)/workspaces/[id]/projects/[projectId]/issues/new/page.tsx
app/(dashboard)/workspaces/[id]/projects/[projectId]/issues/[issueId]/page.tsx
```

## No fourth role system — issues are gated by `ProjectMember.role`

The spec's permission list (Create/Edit/Delete/Assign/Comment/Upload/LogTime/ManageWatchers)
maps directly onto eight new `issue:*` entries added to `PROJECT_PERMISSIONS`
(`backend/src/constants/projectRoles.constants.ts`) — the same third role system Phase 4
introduced. `issue:delete` is intentionally narrower than `issue:edit` (only `manager`+ can
hard-delete; `developer`/`qa` can edit but not delete), mirroring the rank gap already in that
role table. Beyond the role-level gate, `issue.service.ts#assertCanEditIssue` adds one row-level
rule: a `reporter`/`guest` (or an implicit viewer) may only edit issues **they personally
reported** — every other role may edit any issue in the project once `issue:edit` is granted.

## Issue status/priority/labels reuse Phase 4's `ProjectStatus`/`ProjectPriority`/`ProjectLabel`

An `Issue.statusId`/`priorityId`/`labelIds` are foreign keys into the OWNING project's own Phase 4
taxonomy collections, not a fixed enum and not a new per-issue model. This is exactly what those
three Phase 4 models existed to support — the spec's own DB-model list for Phase 5 has no
"IssueStatus"/"IssuePriority" model, confirming the intent. Two small, additive extensions to
Phase 4's seed data followed from this:

- `DEFAULT_STATUSES` grew from 4 to 8 rows (Todo/In Progress/In Review/QA/Blocked/Done/Closed/
  Cancelled) and `STATUS_CATEGORIES` gained a `cancelled` category — Phase 4 only needed a
  minimal workflow since Issues didn't exist yet.
- `DEFAULT_PRIORITIES` gained `Urgent` (Lowest→Critical existed since Phase 4).

Both changes only affect **newly created** projects' seeded rows — no existing `ProjectStatus`/
`ProjectPriority` document is touched.

## `ISSUE_TYPES` grew from a 5-item placeholder to the full 11

Phase 4's `project.constants.ts` already had `ISSUE_TYPES` (task/bug/story/epic/subtask) as an
explicit placeholder for "a later phase" (see that file's own comment) to fill in for real. Phase
5 extends it additively to all 11 spec types (+ spike/improvement/research/hotfix/
feature_request/support) — every existing `Issue.type`/`Project.defaultIssueType` value written
under Phase 4 remains valid.

## Epics and Subtasks are Issues, not separate models

An Epic is an `Issue` with `type: 'epic'`; a subtask is an `Issue` with `parentIssueId` set. Epic
Progress/Timeline/Members/Statistics/Child Issues and subtask hierarchy/progress are all computed
by querying `Issue.find({ epicId })` / `Issue.find({ parentIssueId })` — never stored redundantly.
This is the standard Jira/Linear pattern and matches the spec listing "Epic" as both an Issue Type
AND a feature section.

## `Sprint` is wired through but not modelled yet

`Issue.sprintId` exists (nullable, no `ref` integrity enforced) because the spec's own hierarchy
diagram ("Workspace → Project → Sprint (Optional) → Epic (Optional) → Parent Issue (Optional)")
requires the field. The `Sprint` collection itself doesn't exist — Phase 5's DB-model list doesn't
include it, and Boards/Sprints is Phase 6. Wiring the field through now means Phase 6 doesn't need
an `Issue` schema migration to add it later.

## Issue key generation — a new `Counter` model, not a field on `Project`

Human-readable keys ("WEB-125") need an atomic per-project sequence. Rather than adding a counter
field to Phase 4's `Project` model (which would mean modifying a Phase 4 schema for a Phase 5
concern), a small standalone `Counter` collection (`{ key: 'issue:<projectId>', seq }`) is
incremented atomically via `findOneAndUpdate({ $inc: { seq: 1 } }, { upsert: true })`. Moving an
issue to a different project **re-mints its key** under the destination's own counter (matching
real Jira behavior) — the old key is simply vacated, not reserved or redirected.

## Custom Fields, Environment/Version/Severity/Reproducibility — freeform, not modelled

The spec lists "Custom Fields" among Issue Information fields but its own DB-model list has no
"CustomFieldDefinition" model (unlike Labels/Statuses/Priorities, which got full per-project CRUD
in Phase 4). `Issue.customFields` is a `Mixed` bag with no admin-defined schema — a future phase
could layer type-safe custom-field definitions on top without migrating this data. Likewise,
`environment`/`version`/`fixVersion`/`severity`/`reproducibility` are plain fields (the latter two
backed by fixed option lists in `issue.constants.ts`) rather than managed "Version"/"Severity"
collections — again matching the DB-model list's own omission.

## Rich text is TipTap JSON everywhere, not HTML

`Issue.description` and `IssueComment.body` both store a TipTap ProseMirror JSON document
(`Record<string, unknown>` — validated only loosely by Zod, since the editor itself is the
authority on structural correctness). `descriptionText`/`bodyText` are plain-text extractions kept
in sync on every write, purely so `GET /api/issues?search=` can regex-match without parsing rich
JSON per row. The frontend has exactly one editable component (`RichTextEditor`, full toolbar) and
one read-only renderer (`RichTextContent`, via `generateHTML` — no live editor instance needed
just to display a comment). Both share the same extension set so what renders read-only matches
what was authored. Markdown import/export uses `tiptap-markdown`; emoji has no dedicated
extension — inserting one is just `insertContent('😀')`, since an emoji is plain Unicode text once
in the document. `@mention` autocomplete is a hand-rolled `ReactRenderer` popup (not tippy.js, to
avoid a dependency neither this app nor its React 19 constraint otherwise needs) — see
`components/richtext/mentionSuggestion.tsx`'s doc comment for why `onKeyDown` has to track
`items`/`command` in closure variables rather than reading them off its own props (TipTap's
`SuggestionKeyDownProps` only carries `view`/`event`/`range`).

## `IssueActivity` vs `IssueHistory` — two logs, two audiences

Both are written from the same `issue.service.ts#update` call, but serve different tabs:

- **`IssueActivity`** — a human-readable sentence feed ("Alice changed status to Done"), the exact
  same shape/reasoning as Phase 3/4's `ProjectActivity`/`WorkspaceActivity`. `action` is a
  dot-namespaced string (`issue.updated`, `issue.moved`, ...), never an enum, so new activity
  types in later phases don't need a migration.
- **`IssueHistory`** — the spec's "AUDIT LOG" — one row per **update call** (not per field), each
  carrying a `changes[]` array of `{ field, oldValue, newValue, oldValueDisplay, newValueDisplay }`.
  The display strings are resolved and frozen **at write time** by `issue.service.ts`'s
  `displayValueFor()` — e.g. a changed `statusId` gets its status *name*, an `assigneeId` gets a
  full name — because the service already has the resolved entities in hand from the update it
  just performed. Reading the History tab therefore never needs a join. `description` changes are
  never diffed for equality (a large opaque JSON blob) — any provided `description` is always
  treated as changed, shown as `[rich text updated]`.

## Watchers *are* Followers — one model, one set of endpoints

The spec's "Watchers" section (Add/Remove/Notify) and "Followers" section (Follow/Unfollow) are
the same feature under two names — watching an issue is exactly what "following" means everywhere
else in the app. `IssueWatcher` backs both: self-add/self-remove needs no special permission
(that's "Follow"/"Unfollow"); adding or removing *someone else* requires `issue:manage_watchers`
(that's "Add Watcher"/"Remove Watcher"). The reporter and assignee are auto-subscribed on create;
commenting auto-subscribes the commenter if they weren't already watching.

## Issue Relations — a typed-edge model; Parent/Child is a plain FK

`IssueRelation` covers the spec's symmetric-typed links (Blocks/BlockedBy/Duplicate/
Related/DependsOn/RelatesTo) as directed edges — creating a `blocks` relation from A→B
auto-creates the inverse `blocked_by` row from B→A (see `ISSUE_RELATION_INVERSE`), so "what blocks
this" and "what does this block" are both single-collection queries. Parent/Child is **not** an
`IssueRelation` — it's `Issue.parentIssueId`, a single-valued foreign key, because it's a
hierarchy relationship, not a many-to-many graph edge. The Relations panel renders as a flat
labeled list ("Blocks: WEB-12"), not a node/edge graph — for the realistic handful of relations one
issue carries, a true force-directed "Issue Relation Graph" (as the spec's UI-components list
names it) would add visual complexity without adding information; it's a more natural fit once
Phase 6 (Boards) already has a canvas-based surface to reuse.

## Time Tracking — Pause and Stop share one implementation

`IssueTimeLog.type` is `'manual'` or `'timer'`. A timer entry starts with `stoppedAt: null`; in
this model, **pausing just ends the current segment** — starting again begins a brand-new segment
row rather than resuming the paused one. Total logged time is the sum of every row (manual +
every timer segment), so a paused-and-resumed session is simply two timer rows. "Pause Timer" and
"Stop Timer" are therefore two controller/route entry points calling the exact same
`issueTimeLog.service.ts#stopTimer`. Logging time (manual or via stopping a timer) auto-decrements
`Issue.remainingEstimateMinutes` (floored at 0) when an original estimate is set.

## Attachments — supersession chains, not diffs; no thumbnailing yet

Re-uploading a file "over" an existing attachment (`replacesAttachmentId`) creates a **new** row
chained via `previousVersionId`, flips `isLatest` from the old row to the new one — the same
supersession simplification Phase 4 used for single-slot storage, just applied to a chain. Deleting
the current `isLatest` row promotes its `previousVersionId` back to latest rather than leaving the
slot empty. There's no server-side thumbnail generation (no image-processing dependency exists yet
in this codebase) — images render at natural size, capped by CSS, in the gallery. `mimeType`
allowlist and 25MB size cap live in `constants/issue.constants.ts`.

## Merging issues

`POST /api/issues/:id/merge` re-parents the source issue's comments and attachments onto the
target (`issueCommentRepository.reassignIssue`/`issueAttachmentRepository.reassignIssue`), marks
the source `isMerged: true` + archived (so it drops out of default lists but stays reachable by
direct link), and logs activity on both issues. **Relations are not migrated** — a documented
simplification; a merged issue's own relation rows are left in place, which is harmless since the
issue itself still exists, just marked merged.

## Moving an issue resets its project-scoped taxonomy

Since `statusId`/`priorityId`/`labelIds` are foreign keys into the OWNING project's Phase 4
collections, moving an issue to a different project resets status to that project's default
("Todo"-equivalent) status and clears priority/labels — there is no cross-project taxonomy mapping
in this phase. The caller re-triages after moving. The issue's key is re-minted (see the Counter
section above).

## "Duplicate", "Clone", and "Copy" — three named actions, two endpoints, one implementation

Unlike Phase 4 (where the spec's literal endpoint list only had one endpoint for both "Duplicate"
and "Clone"), Phase 5's endpoint list has **both** `/duplicate` and `/clone` — so both routes exist,
but they call the identical `issue.service.ts#duplicate`, which optionally takes a
`cloneToProjectId` to target a different project (triggering the same taxonomy-reset as `move`).
"Copy Issue" from the spec's CRUD-action list has no separate endpoint — it's the general UI verb
for either operation, not a third code path.

## Additions beyond the spec's literal endpoint list

Following the same reconciliation pattern Phase 4 established (documented there for
Labels/Statuses/Priorities GET endpoints), a number of endpoints exist because the corresponding
spec **feature section** cannot function without them, even though the literal endpoint list
didn't enumerate them:

| Addition | Why |
| --- | --- |
| `GET /api/issues/:id/comments` | A comment thread can't render without a list endpoint. |
| `POST /api/issues/comments/:id/react` | Backs the spec's emoji reactions on comments. |
| `GET /api/issues/:id/attachments`, `GET /api/issues/attachments/:id/versions` | Attachment gallery + "Version History". |
| `GET/POST/PATCH/DELETE` under `/checklists/:id/items` | "Todo Items" can't be managed with only checklist-level CRUD. |
| `GET /api/issues/:id/time-log`, `/time-log/start`, `/time-log/pause`, `/time-log/stop`, `/time-log/running` | Start/Pause/Stop Timer and Time History are explicit spec features; the literal list only gave manual logging. |
| `GET/POST/DELETE` under `/:id/relations` | Issue Relationships is an explicit spec feature with no listed endpoints. |
| `GET /api/issues/:id/subtasks`, `/:id/epic-children` | Power the Subtasks/Epics feature sections. |
| `POST /api/issues/:id/convert` | "Convert Issue Type" is in the spec's CRUD list but has no listed endpoint. |
| `GET /api/issues/stats` | Feeds the Phase 4 project dashboard's issue counters (see below). |
| `POST /api/issues/bulk/{assign,status,priority,labels,archive,delete,move,duplicate}` | The entire "BULK ACTIONS" section — flat, not nested under one project, since a bulk selection can span projects; permission is re-checked per issue inside `issueBulk.service.ts` rather than via route middleware. |

## Real-time — one Socket.IO server, rooms joined client-side

`socket/socketManager.ts` runs a single, namespace-free Socket.IO server sharing the HTTP server's
port (`server.ts` now wraps the Express app in a plain `http.createServer` specifically so both
can coexist). JWT handshake auth reuses the same access token/verification the REST API uses.
Rooms (`project:<id>`, `issue:<id>`) are joined **client-side after connecting** — a user's active
project/issue changes constantly while navigating, and reconnecting on every navigation would be
wasteful — and every join is **re-verified server-side** against the identical visibility-tiered
access rule `issueAccess.middleware.ts` enforces over REST, so a socket can't be used to read a
private project/issue the connecting user has no access to. Presence and typing indicators are
ephemeral, room-broadcast events only (`presence:ping`/`presence:update`, `issue:typing`) — never
persisted to MongoDB, matching the spec's framing of them as live UI state, not history.

On the frontend, `useIssueRealtime(issueId)` joins the issue room and invalidates every
issue-scoped TanStack Query cache as matching events arrive (see its `INVALIDATION_MAP`), plus
exposes `typingUserIds`/`viewerIds`/`setTyping`. `useProjectIssuesRealtime(projectId)` joins the
project room purely to invalidate the issues list + stats caches when anyone creates/updates/
deletes/moves/merges an issue.

## Views — one Table component, one List/Compact component, not three

The spec's Table/List/Compact/Detail views are the same `IssueListItem[]` rendered by two
components: `IssueTable` (the default — dense, sortable-by-column) and `IssueListRows` (List, or
Compact via a `compact` prop that drops labels/priority/secondary metadata to one line). "Detail
View" is simply the Issue Detail page itself, not a fourth list-rendering mode.

## Filters — canned views resolved server-side against the caller's identity

`GET /api/issues?filter=` accepts the spec's saved-view names (`my_issues`, `assigned_to_me`,
`overdue`, `blocked`, `high_priority`, `recently_updated`, ...) and `issue.service.ts#listForWorkspace`
resolves each into concrete repository filter fields using the **calling user's own id** — so the
same `filter=my_issues` query string means the right thing regardless of which page issued it,
instead of the frontend having to compute `assigneeId=<me>` itself. `blocked`/`high_priority` need
a secondary lookup (which `ProjectStatus`/`ProjectPriority` rows count as "blocked"/"high") scoped
to either the requested project or every project the caller belongs to in that workspace — those
two filters, plus every non-`recent_created` sort, use a **bounded window + `nextCursor: null`**
fallback rather than true cursor-stable pagination, the identical trade-off Phase 4 documented for
its own non-default project sorts.

## Frontend pages are consolidated, matching the phase-4 precedent

The spec's frontend-pages list names "Issue Timeline", "Issue Activity", "Issue History", "Issue
Attachments", "Issue Time Tracking", "Issue Comments", and "Issue Checklist" as if they were seven
separate pages. They are seven **tabs** on one Issue Detail page (`Tabs` component, one panel
component each) — the same consolidation reasoning Phase 4 applied to its own settings tabs.
Similarly, "Issues List" is one `IssuesListView` component reused by both the workspace-wide
`/workspaces/:id/issues` page and the project-scoped `/workspaces/:id/projects/:projectId/issues`
page, rather than two parallel implementations.

## Keyboard shortcuts

`C` (create — scoped to the project Issues page, since it needs project context), `E`/`A`/`D`/
`Delete` (edit/assign/duplicate/delete — scoped to the Issue Detail page via
`useIssueKeyboardShortcuts`), and `Ctrl/Cmd+K` (global search — mounted once in
`DashboardLayout.tsx` so it works from anywhere in the dashboard shell) are all implemented.
`Ctrl/Cmd+K`'s search (`GlobalIssueSearchModal`) is scoped to issues for this phase; a true
cross-entity search (projects, people, documents) is a natural extension once those domains have
their own search indexes.

## Wiring into the Phase 4 project dashboard

`ProjectStatisticsDto.totalIssues/completedIssues/openIssues/overdueIssues` were `0` placeholders
in Phase 4 (its own comment said "until Phase 5's Issue model exists"). `project.service.ts`'s
`getStatistics`/`getDashboard` now call `issueRepository.getStatsForProject`, filling them in for
real — an explicitly-anticipated, additive change to a Phase 4 file, not a behavior change to
anything that previously worked.

## Additive-only changes to Phases 1–4 files

Every change below adds new exports/fields/routes; nothing already shipped had its behavior
changed.

- `constants/project.constants.ts` (backend + frontend): `ISSUE_TYPES` 5→11 values,
  `STATUS_CATEGORIES` +`cancelled`, `DEFAULT_STATUSES` 4→8 rows, `DEFAULT_PRIORITIES` +`Urgent`.
- `constants/projectRoles.constants.ts` (backend + frontend): `PROJECT_PERMISSIONS` +8 `issue:*`
  entries, filled into every role's permission list.
- `repositories/projectLabel.repository.ts`: added `incrementUsageCount` (wires up the
  `usageCount` field Phase 4 left at a permanent 0).
- `repositories/user.repository.ts`: added `findManyByIds` (batch resolve issue assignee/reporter
  summaries in one query instead of N).
- `services/storage.service.ts` + `middlewares/upload.middleware.ts`: added
  `saveIssueAttachment`/`deleteIssueAttachment` + a broader-mime-type multer instance, alongside
  the existing image-only avatar/logo/icon driver methods.
- `services/email.service.ts`: added `sendIssueAssignedEmail`/`sendMentionedInCommentEmail`/
  `sendWatcherNotificationEmail`.
- `services/project.service.ts`: `getStatistics`/`getDashboard` now read real issue counts (see
  above) instead of returning hardcoded zeros.
- `server.ts`: now creates a plain `http.Server` wrapping the Express app (instead of calling
  `app.listen` directly) so Socket.IO can attach to the same port; `app.ts` itself is unchanged.
- `app.ts`: added the `@/types/issue.types` side-effect import (same Express-augmentation
  registration pattern Phases 3/4 already established).
- `routes/index.routes.ts`: mounted `/issues`.
- `constants/routes.constants.ts` (frontend): added `workspaceIssues`/`projectIssues`/
  `issueCreate`/`issueDetail` builders.
- `components/layout/Sidebar.tsx` (frontend): the "Issues" nav item now links to
  `workspaceIssues(currentWorkspace.id)` when a workspace is active, exactly like "Projects"
  already did.
- `layouts/DashboardLayout.tsx` (frontend): mounts the Ctrl/Cmd+K search modal + its keydown
  listener.
- Project Dashboard page (frontend): added an "Issues" quick-action button next to
  Settings/Add-member.
- Project Settings page (frontend): `PERMISSION_LABEL` map extended with the 8 new `issue:*`
  entries (a straightforward TypeScript exhaustiveness requirement from the `PROJECT_PERMISSIONS`
  extension above, not a behavior change).

## API endpoints

```
POST    /api/issues
GET     /api/issues
GET     /api/issues/stats
GET     /api/issues/:id
PATCH   /api/issues/:id
DELETE  /api/issues/:id
POST    /api/issues/:id/archive
POST    /api/issues/:id/restore
POST    /api/issues/:id/duplicate
POST    /api/issues/:id/clone
POST    /api/issues/:id/move
POST    /api/issues/:id/convert
POST    /api/issues/:id/merge
GET     /api/issues/:id/subtasks
GET     /api/issues/:id/epic-children

POST    /api/issues/:id/comments
GET     /api/issues/:id/comments
PATCH   /api/issues/comments/:id
DELETE  /api/issues/comments/:id
POST    /api/issues/comments/:id/react

POST    /api/issues/:id/watchers
DELETE  /api/issues/:id/watchers/:userId
GET     /api/issues/:id/watchers

POST    /api/issues/:id/attachments
GET     /api/issues/:id/attachments
DELETE  /api/issues/attachments/:id
GET     /api/issues/attachments/:id/versions

GET     /api/issues/:id/checklists
POST    /api/issues/:id/checklists
PATCH   /api/issues/checklists/:id
DELETE  /api/issues/checklists/:id
POST    /api/issues/checklists/:id/items
PATCH   /api/issues/checklists/:id/items/:itemId
DELETE  /api/issues/checklists/:id/items/:itemId

POST    /api/issues/:id/time-log
GET     /api/issues/:id/time-log
POST    /api/issues/:id/time-log/start
POST    /api/issues/:id/time-log/pause
POST    /api/issues/:id/time-log/stop
GET     /api/issues/:id/time-log/running

GET     /api/issues/:id/relations
POST    /api/issues/:id/relations
DELETE  /api/issues/:id/relations/:relationId

GET     /api/issues/:id/activity
GET     /api/issues/:id/history

POST    /api/issues/bulk/assign
POST    /api/issues/bulk/status
POST    /api/issues/bulk/priority
POST    /api/issues/bulk/labels
POST    /api/issues/bulk/archive
POST    /api/issues/bulk/delete
POST    /api/issues/bulk/move
POST    /api/issues/bulk/duplicate
```

## Database schemas

`Issue`, `IssueComment`, `IssueAttachment`, `IssueWatcher`, `IssueRelation`, `IssueChecklist`,
`IssueTimeLog`, `IssueActivity`, `IssueHistory` — all nine models the spec's DB-model list names,
plus `Counter` (a small infra model outside that list, justified above). Full field-level
documentation is in each model file's own doc comment.

## Verification

**Backend**: `tsc --noEmit`, `eslint .`, and `tsc && tsc-alias` (full build) all pass clean.
Verified live against a real MongoDB Atlas-backed server (SMTP temporarily disabled, same pattern
as Phases 3/4) across ~20 scenarios: issue create (default status resolution, auto-watch,
key generation) → status change (completedAt set/cleared, history + activity logged with resolved
display names) → comments (create/react/pin) → watchers (auto-subscribe verified) → checklists
(create/add-item/toggle — caught and fixed a real bug where toggling an item threw, because
spreading a Mongoose subdocument directly drops accessor-backed fields like `_id`) → manual time
log + start/stop timer → bidirectional relation creation (`blocks`↔`blocked_by`) → duplicate
(caught and fixed a real bug where the response echoed a stale pre-increment `watcherCount`) →
bulk status update → project dashboard stats reflecting real issue counts → cross-project/
cross-workspace access control (404 non-disclosure for outsiders on private projects, verified for
both `requireIssueAccess` and `requireProjectAccessForIssueCreate`) → convert type → move (key
re-minted under destination project) → merge (comments re-parented, counts transferred).

**Frontend**: `tsc --noEmit`, `eslint`, and a full `next build` (16 routes, including all four new
Phase 5 pages) all pass clean. One genuine cross-version incompatibility was found and fixed along
the way: `z.coerce.number()` (zod v4) produces a `Resolver<T>` from `@hookform/resolvers/zod` v5
that fails to structurally unify with `useForm<T>`'s expected `Resolver<T>` — numeric form fields
now stay `z.number()` in the schema, with the DOM `<input type="number">`'s string value converted
to `Number(...)` explicitly in the `Controller`'s `onChange`. After a clean `.next` rebuild and
server restart, all four new pages (`workspace issues`, `project issues`, `create issue`, `issue
detail`) were curled end-to-end against a live backend and returned `200` with no embedded error
overlay in the rendered HTML, and the backend log showed no errors during those requests.
Actual browser-rendered interaction (drag-and-drop upload clicks, TipTap toolbar clicks, live
Socket.IO multi-tab presence) was **not** visually verified — no browser-automation tool is
available in this environment, the same caveat carried forward from Phases 3–4.
