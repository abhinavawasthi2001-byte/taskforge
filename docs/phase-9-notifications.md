# Phase 9 — Notifications, Activity Center & Real-Time Collaboration

## Folder structure

### Backend (`backend/src/`)

```
constants/notification.constants.ts     NOTIFICATION_TYPES (closed enum), channels, modes,
                                         digest frequencies, entity types, ACTIVITY_ACTIONS
models/notification.model.ts             Notification (one row per recipient per event)
models/notificationPreference.model.ts   NotificationPreference (one row per user+scope)
models/activity.model.ts                 Activity — the UNIFIED cross-entity feed (new)
models/announcement.model.ts             Announcement (workspace-scoped)
models/mention.model.ts                  Mention (durable mention history)
                                         (NO Presence model, NO Inbox model — see below)
utils/mentionExtractor.util.ts           TipTap doc → mention user ids (authoritative source)
utils/notificationMapper.util.ts         Doc(s) → DTO, incl. shared PopulatedActor/WithActor
interfaces/notification.interface.ts     NotificationDto, NotificationPreferenceDto, ActivityDto,
                                         AnnouncementDto, MentionDto, PresenceEntryDto,
                                         InboxSummaryDto, NotificationCountsDto
repositories/notification.repository.ts, notificationPreference.repository.ts,
             activity.repository.ts, announcement.repository.ts, mention.repository.ts
services/notification.service.ts         THE dispatcher — gating + delivery for every channel
services/presence.service.ts             In-memory presence registry (Redis-swappable seam)
services/activityFeed.service.ts         Unified feed writes + workspace/project/user reads
services/announcement.service.ts         Announcement CRUD + member fan-out
services/digest.service.ts               Daily/weekly digest sweep (hourly setInterval)
services/issueNotifications.service.ts   Every issue-domain hook (created/updated/comment/attachment)
services/collabNotifications.service.ts  Every non-issue hook (sprint/member/invitation/release/
                                         board/project/workspace)
controllers/notification.controller.ts, inbox.controller.ts, activity.controller.ts,
            announcement.controller.ts, presence.controller.ts
validators/notification.validators.ts    Every Zod schema for the above
routes/notification.routes.ts            /api/notifications
routes/preference.routes.ts              /api/preferences (→ /notifications endpoints)
routes/activity.routes.ts                /api/activity + /api/inbox + /api/presence (3 routers)
routes/announcement.routes.ts            /api/announcements
socket/socketManager.ts                  EXTENDED: user/workspace rooms, emitToUser/emitToWorkspace,
                                         presence transitions, connectionStateRecovery
```

### Frontend (`frontend/src/`)

```
types/notification.types.ts              Hand-mirrored DTOs + enums
services/notification.service.ts         notificationApi — every Phase 9 endpoint
contexts/NotificationContext.ts, NotificationProvider.tsx
                                         App-wide live pipeline: socket connect, unread badge,
                                         toast-or-browser-push per event (in AppProviders,
                                         directly inside AuthProvider)
hooks/useInboxSummary.ts, useAnnouncements.ts, useWorkspacePresence.ts
utils/buildNotificationRoute.util.ts     Notification → deep-link route
utils/describeActivity.util.ts           Unified feed row → human sentence
utils/extractMentionIds.util.ts          TipTap doc → mention ids (mirror of backend extractor)
components/notification/
  NotificationBell.tsx                   Navbar bell (live badge) + quick-triage Drawer
  NotificationCard.tsx                   Shared row (drawer + pages)
  AnnouncementBanner.tsx                 Pinned-under-Navbar banner (localStorage dismissal)
  IssuePresenceBar.tsx                   Viewer avatar stack + NAMED typing indicator
app/(dashboard)/notifications/page.tsx   Notification Center (views/type/search/load-more)
app/(dashboard)/inbox/page.tsx           Inbox (6 tabs with live badges)
app/(dashboard)/activity/page.tsx        Activity Center (workspace ⇄ everywhere scopes)
app/(dashboard)/settings/notifications/page.tsx    Preference editor (global + per-workspace)
app/(dashboard)/workspaces/[id]/announcements/page.tsx   Announcements read/manage
```

## The dispatcher is ONE pipeline; hook points only compute audiences

`notification.service.ts#dispatch` is the single delivery path: dedupe → drop the actor →
per-recipient preference resolution (project row → workspace row → global row → built-in default,
most-specific-wins) → mode gating (`mentions_only`/`assigned_only`/`disabled`) → batch `insertMany`
of in-app rows → live `notification:new` to each recipient's `user:` room → best-effort email.
Callers never touch channels; they only decide WHO should hear about WHAT
(`issueNotifications.service.ts` and `collabNotifications.service.ts` concentrate all of that, so
each touch inside a Phase 2–8 service is a single line — the same shape as Phase 7's
cascade-delete touches). Everything is best-effort: a delivery failure logs and never fails the
mutating request, the same contract every outbound email has had since Phase 2.

This REPLACED three Phase 4/5 direct-email call sites (`sendIssueAssignedEmail` ×2,
`sendAddedToProjectEmail`, and comment-only `notifyWatchersAndMentions`) rather than duplicating
them — those emails now flow through preference gating instead of being unconditional. It also
closes a documented Phase 5 gap: `sendWatcherNotificationEmail`'s docstring claimed status changes
notify watchers, but no call site existed — `issue_status_changed` now actually fires.

## One row per recipient; display strings frozen at write time

A comment mentioning three people writes three Notification rows — read/star/archive state is
per-user, and per-user state arrays on a shared row grow unboundedly and index terribly.
`title`/`body` are rendered sentences frozen AT DISPATCH TIME (the same decision as Phase 5's
IssueHistory display values): a notification is a record of what you were told and must not
rewrite itself when the issue it points to is later renamed. The id references exist for
deep-linking only (`buildNotificationRoute` on the frontend).

## Spec reconciliation — models that deliberately do NOT exist

- **No Presence model.** Presence is ephemeral by definition (stale seconds after a deploy);
  persisting it adds a write per connect/disconnect for data whose authoritative source is the
  live socket server. `presence.service.ts` is an in-memory registry (two Maps) behind a service
  interface — THAT interface is the "Redis-ready architecture" seam: a multi-instance deployment
  swaps the Maps for Redis without touching any caller. `lastSeenAt` honestly survives only for
  the process lifetime.
- **No Inbox model.** The spec's Inbox (Assigned/Mentions/Watching/Unread/Archived/Starred) is a
  set of VIEWS: four tabs are notification-list filters (`Notification.isStarred` exists to back
  the Starred tab), Mentions reads the Mention history, Watching reads Phase 5's IssueWatcher rows.
  Same reasoning as Phase 8's "Saved Views ARE SavedSearch."
- **No `workflow_triggered`/`automation_triggered` notification types.** No workflow/automation
  engine exists in any phase — this app never ships dead enum values for events that cannot fire.
  Adding one later is one line in the constants plus a dispatch call at the new feature's hook.
- **Mention IS a model** (the spec lists it) — but it exists SEPARATELY from `comment_mention`
  notifications because a notification is deletable ephemera while "where have I been mentioned"
  is a durable record (Mention History + the Inbox Mentions tab read from it).

## The unified Activity model vs. $unionWith over five collections

Phases 3–7 left activity fragmented across five per-entity collections, each indexed only by its
own entity id — "everything in this workspace" would need a five-way `$unionWith` whose
issue-level branch has no workspace-scoped index to run on (IssueActivity rows don't carry a
workspaceId). Phase 9 adds the spec's `Activity` model as a unified WRITE-TIME feed: the same
hook points that dispatch notifications append one row here, making the Activity Center a plain
`{workspaceId, _id: -1}` indexed find. Trade-off, stated honestly in the UI's empty state: the
unified feed records events from Phase 9 deployment onward — the per-entity logs remain the
complete histories and still power every per-entity Activity tab. `action` is a closed enum (the
spec's ACTIVITY TYPES list verbatim); `metadata` freezes display ingredients (issue key, sprint
name, from/to status) so `describeActivity` renders sentences with zero lookups.

## Socket architecture (extended, not rebuilt)

Phase 5's `socketManager.ts` gains, additively:

- **`user:${userId}` room** — joined automatically at connection (identity from the verified JWT
  handshake; a user may always hear about themselves). The delivery channel for
  `notification:new`/`notification:update`, reaching every open tab.
- **`workspace:${workspaceId}` room** — `workspace:join`/`workspace:leave`, membership re-verified
  server-side exactly like the existing project/issue joins. Carries `user:online`/`user:offline`,
  `activity:new`, `announcement:new`/`announcement:update`.
- **`emitToUser`/`emitToWorkspace`** helpers beside the existing `emitToProject`/`emitToIssue`.
- **Server-side presence registry** — connect/disconnect maintain online state; only the FIRST
  socket of N tabs broadcasts `user:online`, only the last close broadcasts `user:offline`, to
  every workspace the user belongs to (only members can be in those rooms — no leak).
- **`connectionStateRecovery`** (≤2 min) — Socket.IO's own heartbeat detects drops; short
  disconnects replay rooms + buffered events ("Sync Missed Events"). Longer gaps fall back to the
  clients' refetch-on-reconnect (`NotificationProvider` refetches counts on every `reconnect`).

Existing events, rooms, and the "minimal payload, clients re-fetch" convention are untouched.

## Mentions: the doc's own nodes are the source of truth

Phase 5 derived `mentionedUserIds` by plaintext name-matching on the comment text — fragile
(false-positives on a name typed in prose, ambiguous for shared names) even though the TipTap
mention extension stores the real user id on every mention node. Phase 9 fixes both sides:
`utils/mentionExtractor.util.ts` (backend) walks the doc for `{type:'mention', attrs:{id}}` nodes
and is authoritative (client-supplied ids are unioned in for backward compatibility, invalid ids
dropped); the frontend's `extractMentionIds.util.ts` sends ids from the same nodes. Issue
DESCRIPTIONS now support mentions too (`issue_mention` on create, and on update only for NEWLY
added mentions — re-saving a description must not re-ping everyone).

## Notification preferences: sparse rows, most-specific-wins

One `NotificationPreference` row per (user, scope): global, per-workspace, or per-project, with a
unique compound index making ties impossible. A user with zero rows gets the built-in default
(all channels, mode `all`, no digest) — no per-user seeding/backfill. Deleting a scoped row IS
"reset to default." `mentions_only` allows only mention types; `assigned_only` allows assignment
AND mention types (muting a direct call-out is never what that mode means). Channels: `in_app`
covers the stored row + its socket delivery; `push` is the Browser Notification API (triggered
client-side off the same socket event — there is deliberately NO service-worker web-push/VAPID
infrastructure, so "push" honestly means "browser notifications while the app is open in a
background tab", which is exactly what the spec's "Browser Notification API" section describes);
`email` routes through the generic `sendNotificationEmail` template. Slack/Teams/Discord are
future channels: one new sender in the dispatcher, no schema change.

## Digests: an hourly sweep, not a job queue

`digest.service.ts` scans preference rows whose `daily`/`weekly` digest is due
(`lastDigestSentAt` older than the window or never sent), emails the user's unread notifications
from that window, and stamps `lastDigestSentAt` — the stamp makes the hourly `setInterval` sweep
idempotent, and a missed sweep (server down) catches up on the next run instead of dropping a
digest. Quiet windows stamp WITHOUT sending (never an empty digest email). Single-process
semantics match everything else in this app; the Redis-ready seam is the same one presence uses.

## Announcements

Workspace-scoped, publish/edit/delete gated by the existing `workspace:manage` (owner/admin) — no
new permission minted, same judgment as Phase 8 adding zero permission constants. Publishing fans
out `announcement_published` through the standard dispatcher (preferences apply) plus a live
`announcement:new` to the workspace room. The banner (pinned-first, active-only, `expiresAt` ages
time-boxed notices out automatically) renders under the Navbar; dismissal is per-browser
localStorage — "I've read this," not "delete it for everyone."

## Real-time UI decisions

- `NotificationProvider` (AppProviders, directly inside AuthProvider) connects the shared socket
  once authenticated — notifications flow on EVERY page, not only pages that mount a realtime
  hook. Per event: badge bump, query invalidation, and ONE surface — an in-app toast when the tab
  is visible, a browser Notification (deep-linking on click) when hidden. Never both.
- `DashboardLayout` mounts `useWorkspacePresence(currentWorkspace.id)` so the active workspace's
  room stays joined from any page (presence, activity, announcement banner all ride it).
- Phase 5 collected issue-viewer presence ids but never rendered them; `IssuePresenceBar` now
  shows the viewer avatar stack and a NAMED typing indicator ("Priya is typing…"), resolving names
  from the project-member list the issue page already loads for @mention autocomplete.
- The comment thread finally got inline body EDITING (the `(edited)` indicator existed since
  Phase 5 with no way to cause it from the UI). Save stays disabled until the editor fires a real
  change so a no-op edit can't blank the stored plaintext.

## Endpoints (spec list → shipped)

| Spec | Shipped |
| --- | --- |
| `GET /api/notifications` | ✚ `?view=all\|unread\|read\|archived\|starred&type=&search=&cursor=&limit=` |
| `PATCH /api/notifications/:id/read` | plus `/unread`, `/archive`, `/unarchive`, `/star`, `/unstar` |
| `PATCH /api/notifications/read-all` | as specified (static route mounted before `:id`) |
| `DELETE /api/notifications/:id` | as specified |
| — | `GET /api/notifications/counts` (Bell badge + page tabs) |
| `GET /api/activity` | caller's cross-workspace feed |
| `GET /api/activity/workspace/:id` | `requireWorkspaceMember` (param guard reads `:workspaceId`) |
| `GET /api/activity/project/:id` | `requireProjectAccess` (visibility-tiered) |
| `GET /api/inbox` | tab-badge summary; plus `/api/inbox/mentions`, `/api/inbox/watching` |
| `GET /api/presence` | `?workspaceId=` — membership-guarded, in-memory snapshot |
| `PATCH /api/preferences/notifications` | plus GET (render state) and DELETE `/:id` (reset scope) |
| `POST /api/announcements` / `GET /api/announcements` | plus PATCH/DELETE `/:id`; flat routes, Phase 8's `requireWorkspaceMemberFromBody/Query` guards + `workspace:manage` |

## Socket events (spec list → shipped)

`connection`/`disconnect` (now with presence bookkeeping), `join/leave-workspace` →
`workspace:join`/`workspace:leave` (matching the existing `project:join` naming), `join/leave-project`
and `join/leave-issue` (pre-existing), `notification:new`, `notification:update`, `issue:updated`,
`issue:comment*` (pre-existing), `issue:typing` (pre-existing), `issue:viewing` → `presence:update`
(pre-existing name kept — renaming a live event breaks deployed clients for zero benefit),
`user:online`, `user:offline`, `presence:update`, `activity:new`, plus `announcement:new`/`announcement:update`.

## Permissions

Zero new permission constants (Phase 8's posture): notifications/preferences/inbox are inherently
personal (ownership checked per row, 404 — never 403 — for someone else's id, matching the app's
non-disclosure convention); activity feeds re-use the existing workspace/project guards; presence
is workspace-membership-scoped (never global); announcements reuse `workspace:manage`.

## Audit trail

"Notification Sent" is the Notification row itself (`createdAt`); "Notification Read" is
`readAt`; "Mention Created" is the Mention row; "Announcement Published" is the Announcement row
plus its `announcement_published` notifications; "User Online/Offline" is deliberately NOT
persisted (see the no-Presence-model decision) — transitions are observable live via the
workspace room. No separate audit collection was added: every trackable event above already has a
durable, timestamped row.

## Necessary, minimal touches to earlier phases (the complete list)

`issue.service.ts` (create/update → `issueNotifications`, replacing two direct emails),
`issueComment.service.ts` (deleted `notifyWatchersAndMentions`, one `onCommentAdded` call),
`issueAttachment.service.ts` (+1 feed row), `sprint.service.ts` (start/complete +1 each),
`projectMember.service.ts` (add/remove — add replaces the direct email), `workspaceMember.service.ts`
(remove +1), `workspaceInvitation.service.ts` (invite → in-app companion when the address has an
account; accept/link-join → `member_joined`), `release.service.ts#update` (+optional `actorUserId`
param; status→released fires `release_published`), `board.service.ts`/`project.service.ts`/
`workspace.service.ts` update (+1 feed row each), `issueWatcher.repository.ts` (+`countForUser`/
`listForUser`), `projectMember.repository.ts` (+`listUserIdsForProject`), `email.service.ts`
(+`sendNotificationEmail`/`sendDigestEmail`), `server.ts` (+`startDigestScheduler()`),
`workspace.controller.ts`/`release.controller.ts` (pass the actor). Frontend: Navbar's mock
notification dropdown deleted (replaced by `NotificationBell`), `AppProviders` (+1 provider),
`DashboardLayout` (+banner, +workspace room), issue detail page (+`IssuePresenceBar`, named typing),
`CommentThread` (doc-JSON mention ids + inline edit), Sidebar (+Inbox/Activity/Announcements/
Notification Settings), `routes.constants.ts` (+4 routes).

## Verification

- Backend: `npm run typecheck` clean; `npm run build` (tsc + tsc-alias) clean; compiled route
  aggregator loads under Node without a database.
- Frontend: `npm run typecheck` clean throughout (run incrementally per batch). `npm run lint`
  remains blocked by the environment's Node 16 vs. ESLint 9 flat-config incompatibility — the
  same pre-existing caveat documented in every prior phase's verification section.
- Manual end-to-end verification (two browsers, live socket traffic, email console output) needs
  the dev servers, which are run by the user — flagged rather than claimed.
