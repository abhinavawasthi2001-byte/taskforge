# Phase 3 — Workspace & Organization Management

## Folder structure

### Backend (`backend/src/`)

```
constants/
  workspaceRoles.constants.ts    WORKSPACE_ROLES, rank map, permission list, role→permission map
  workspace.constants.ts          Visibilities/sizes/industries/statuses, invitation/link TTLs
models/
  workspace.model.ts               Workspace document — profile fields, invite-link token hash
  workspaceMember.model.ts          One row per (workspace, user) — role, status, joinedAt
  workspaceInvitation.model.ts       Email invitations — tokenHash, status, expiresAt
  workspaceActivity.model.ts          Append-only audit log — action, metadata, actor
repositories/
  workspace.repository.ts             CRUD + listForMembership (owned/joined filters)
  workspaceMember.repository.ts        listForWorkspace (aggregation, see below), findByIdWithUser
  workspaceInvitation.repository.ts     CRUD + status/search filters
  workspaceActivity.repository.ts        log/listForWorkspace/listRecentForWorkspace
services/
  workspace.service.ts                  CRUD, archive/restore, statistics, recent activity
  workspaceMember.service.ts             Role/status changes, removal, ownership transfer — all rank-checked
  workspaceInvitation.service.ts          Email invite + invite-link, accept/reject/resend/cancel
validators/
  workspace.validators.ts                Zod DTOs for every mutating route
middlewares/
  workspaceAccess.middleware.ts           requireWorkspaceMember / requireWorkspaceRole / requireWorkspacePermission
utils/
  cursorPagination.util.ts                 Generic fetch-limit+1-and-slice cursor helper
  slug.util.ts                              slugify + slugWithRandomSuffix (uniqueness retry)
  workspaceMapper.util.ts                    Mongoose doc → DTO mapping
interfaces/
  workspace.interface.ts                     WorkspaceDto/WorkspaceMemberDto/etc.
controllers/ + routes/workspace.routes.ts     Thin HTTP layer, full middleware chains per route
```

### Frontend (`frontend/src/`)

```
types/workspace.types.ts                Mirrors every backend DTO by hand, plus the role/permission enums
validators/workspace.schemas.ts         Zod schemas for create/update/invite forms
services/workspace.service.ts           Every /api/workspaces call — components never call axios directly
constants/workspaceStorage.constants.ts  localStorage keys for "current" + "recent" workspace ids
contexts/WorkspaceContext.ts + WorkspaceProvider.tsx
  Owns the active workspace app-wide: fetches a small active-only list, resolves "current" from
  localStorage (falling back to the first workspace if the stored id is stale), exposes
  switchWorkspace()/hasPermission().
hooks/useWorkspace(s|Members|Invitations|Activity|Statistics).ts
  Thin TanStack Query wrappers, one per resource.
components/workspace/
  WorkspaceCard, WorkspaceAvatar, WorkspaceSwitcher, WorkspaceStatistics, ActivityTimeline
  MemberCard, RoleBadge, VisibilityBadge, MemberStatusBadge, InvitationStatusBadge
  InviteMembersModal, WorkspaceLogoUpload, WorkspaceCoverUpload, ConfirmationModal
app/(dashboard)/workspaces/
  page.tsx                    List (Active/Owned/Joined/Archived tabs, search, cursor "Load more")
  new/page.tsx                 Create
  [id]/page.tsx                  Dashboard/overview (stats, activity, recent members, quick actions)
  [id]/members/page.tsx           Full member table (role/status edits, remove, transfer ownership)
  [id]/invitations/page.tsx        Invitation table (resend/cancel, status filter)
  [id]/settings/page.tsx            Tabbed settings (see "Page consolidations" below)
app/invitations/[token]/page.tsx    Standalone accept/reject (auth required, no dashboard chrome)
app/join/[token]/page.tsx            Standalone invite-link join (joins immediately on load)
```

## Why workspace roles are a separate system from global roles

`User.role` (Phase 2) answers "what can this account do on the platform" — it doesn't vary per
workspace. `WorkspaceMember.role` answers "what can this person do _in this specific workspace_",
and the same user can be Owner in one workspace and Guest in another. Collapsing these into one
field would mean either every workspace membership shares one global role (wrong — that's the
whole point of multi-tenancy) or `User.role` becomes workspace-dependent and stops meaning anything
on its own. Keeping them as two independently-checked systems (`authorize.middleware.ts` for
global, `workspaceAccess.middleware.ts` for workspace-scoped) means neither has to know about the
other.

## Privilege escalation prevention

`workspaceMember.service.ts` enforces rank-based checks (`WORKSPACE_ROLE_RANK`) on every
role/removal mutation:

- A member cannot act on someone at or above their own rank (`target.rank >= actor.rank` → 403) —
  an admin can't manage a fellow admin.
- A member cannot **assign** a role at or above their own rank — only the owner can create admins.
- `owner` is never assignable through the generic "update member" or "invite" endpoints; it only
  ever changes via the dedicated `transferOwnership` flow, which is owner-only and flips the actor
  to `admin` in the same transaction (never leaves two owners or zero owners).
- Self-changes (changing your own role/status, removing yourself) are blocked outright — that's
  what "leave workspace" or "transfer ownership" are for, not a side effect of an edit.

Verified live: a `developer` cannot self-promote, an `owner` cannot assign `owner` via the generic
endpoint, and an `admin` gets 403 attempting to manage another `admin`.

## Invite-link vs email invitation — two deliberately separate flows

An **email invitation** (`WorkspaceInvitation`) is single-use and bound to one address — accepting
it checks `invitation.email === currentUser.email`, so forwarding the email to someone else doesn't
let them in. A **workspace invite link** is reusable (bounded only by a 30-day expiry) and carries
no email at all — anyone holding the URL can join at the configured role. These have different
security properties and different UI (a table of pending/accepted/expired invitations vs. a single
"generate/copy link" action), so they're modeled and routed separately rather than forced into one
generic "invitation" concept. `/invitations/[token]` (accept/reject, one specific invitation) and
`/join/[token]` (join immediately, no decision to make) are separate pages for the same reason.

## Private workspace non-disclosure (404 vs 403)

`requireWorkspaceMember` returns **404**, not 403, for both "workspace doesn't exist" and "you're
not a member" — a private workspace's existence isn't distinguishable from it simply not existing.
Returning 403 for the second case would let anyone confirm a workspace's existence (and therefore
guess at slugs/ids) without ever being a member of it.

## Cursor pagination and the member-search trade-off

`cursorPagination.util.ts` fetches `limit + 1` rows sorted by `_id` descending, then slices — the
presence of that extra row is the "is there a next page" signal, so no separate count query is
needed. `workspaceMember.repository.ts#listForWorkspace` uses an aggregation pipeline instead of
`find()+populate()` because member search matches against the _joined_ user's name/email/username,
which Mongo can't regex-match through a populated field. The cursor filter and sort run before the
`$lookup` so they still use the `(workspaceId, _id)` index efficiently; the search `$match`
necessarily runs after the join, so a workspace with a huge member list and a very sparse search
term could scan more than `limit` rows before filling a page. Accepted as fine at realistic team
sizes — not worth a dedicated search index for this phase.

## Cascade deletion — what's kept vs. removed

Deleting a workspace (`workspace.service.ts#remove`) deletes every `WorkspaceMember` row (nobody
should retain access to a workspace that no longer exists) but **does not** delete
`WorkspaceInvitation` or `WorkspaceActivity` records. Those are kept as historical/audit records —
same reasoning as why Phase 2 keeps `RefreshToken`/`VerificationToken` history distinct from live
session state. This is why `WorkspaceInvitation` deliberately has no TTL index, unlike Phase 2's
verification/reset tokens (which are meant to disappear).

## Page consolidations (explicit deviations from a literal one-page-per-feature reading)

- **Workspace Profile** was folded into the **Workspace Dashboard** (`[id]/page.tsx`) rather than
  being a separate page — the dashboard already needs the workspace's identity (logo, name,
  description, visibility) in its header, so a standalone "profile" page would just be a subset of
  the same data with no distinct purpose.
- **Settings → Members tab** doesn't duplicate the full member table; it links out to the dedicated
  `/workspaces/[id]/members` page. That page needs search, cursor pagination, and per-row role/status
  controls — reproducing all of that inside a settings tab would either be a worse, cramped version
  of the same UI or genuine duplication. Same treatment for the Danger Zone's "Transfer ownership"
  entry, which points at Members rather than re-implementing the picker.
- **Security / Billing / API / Integrations** tabs are honest placeholders — there's no backend for
  any of them yet (no SSO/session-policy model, no billing provider, no API-key model, no
  integration framework). **Audit Logs** is real, not a placeholder: it's `ActivityTimeline` backed
  by the same `GET /:id/activity` endpoint the dashboard widget uses, just with a higher limit.

## Additive-only changes to Phase 2 files

Per "do not modify previous phases," every touched Phase 2 file only gained new, backward-compatible
surface area — nothing existing changed behavior:

- `storage.service.ts`: added `saveWorkspaceLogo`/`deleteWorkspaceLogo`/`saveWorkspaceCover`/
  `deleteWorkspaceCover` to the `StorageDriver` interface; refactored the local driver's internals
  into shared `saveToFolder`/`deleteFromFolder` helpers that `saveAvatar`/`deleteAvatar` now delegate
  to, with identical behavior (folder `avatars`, same filename scheme).
- `email.service.ts`: added `sendWorkspaceInvitationEmail`.
- `validate.middleware.ts`: added `validateQuery` alongside the existing `validateBody` — see the
  Express 5 gotcha below for why it couldn't just replace `req.query`.
- `cropImage.util.ts` (frontend): added an optional `outputSize` param to `cropImageToBlob`, defaulting
  to the original 256×256 — `AvatarUploader` calls it exactly as before; `WorkspaceCoverUpload` is the
  only caller that passes a wide non-square size.
- `routes/index.routes.ts` / `app.ts`: one new route mount and one new side-effect import (see below).

## Known gotchas worth re-reading before touching this code

**Express 5's `req.query` is a getter-only property.** `validateQuery(schema)` parses and stores the
result on `req.validatedQuery`, never on `req.query` itself — confirmed by direct test that
`req.query = {...}` silently no-ops under Express 5. Every workspace list/filter endpoint reads
`req.validatedQuery`, not `req.query`.

**ts-node's lazy compilation vs. `tsc`'s whole-program pass.** The global `Express.Request`
augmentation for `workspaceMember`/`validatedQuery`/`loadedInvitation` lives in
`types/workspace.types.ts`, referenced everywhere only via `import type` (which TypeScript erases
completely). `tsc --noEmit` doesn't care — it type-checks the whole program regardless. But
`ts-node`'s dev server only registers an ambient `declare global` if the file is genuinely
`require()`'d somewhere in the real runtime import graph. It wasn't, so `npm run dev` crashed with
"Property 'validatedQuery' does not exist" despite a clean typecheck. Fixed with an explicit
side-effect import in `app.ts`: `import '@/types/workspace.types';`. If a future phase adds another
global augmentation file, it needs the same side-effect import or it will pass `tsc` and fail `dev`.

**Don't run `next build` while `next dev` is running against the same `.next` directory.** Doing so
mid-session corrupted the dev server's webpack module cache (`Cannot find module
'./vendor-chunks/@tanstack.js'`, a 500 on every page) even though the build itself succeeded and
`tsc`/`eslint` were clean. Fix is `rm -rf .next` and restart `next dev` — not a code bug, just don't
build and dev concurrently against the same output directory.

## API endpoints

All under `/api/workspaces`, mounted in `routes/index.routes.ts`:

```
POST   /                                Create workspace
GET    /                                 List (cursor + filter=active|archived|owned|joined + search)
GET    /:id                               Get one (requires membership)
PATCH  /:id                                Update (workspace:manage)
DELETE /:id                                 Delete (owner only)
POST   /:id/archive | /:id/restore           workspace:manage
GET    /:id/statistics                        Members/projects/issues/storage counts
GET    /:id/activity                           Recent activity feed
POST/DELETE /:id/logo | /:id/cover               Logo/cover image upload+delete
GET    /:id/members                               Cursor-paginated, search-aware member list
PATCH/DELETE /:id/members/:memberId                 Role/status change, removal (member:manage)
POST   /:id/transfer-ownership                        Owner only
POST   /:id/invite                                     Email invitations (member:invite)
GET    /:id/invitations                                 List invitations
POST   /:id/invite-link                                  Generate/rotate the reusable invite link
POST   /invitations/:id/resend | DELETE /invitations/:id   Admin-side, resolved via the invitation itself
POST   /invitations/:token/accept | /reject                 Invitee-side, token-based (no workspace context yet)
POST   /join/:token                                           Join via the reusable invite link
```

`resend`/`cancel` use `/invitations/:id` (no workspace-id segment, matching the spec'd path) — their
middleware (`requireWorkspaceMemberViaInvitation`) loads the invitation first to discover its
`workspaceId`, then applies the identical membership check every other route uses.

## Database schemas

Four new models: `Workspace`, `WorkspaceMember`, `WorkspaceInvitation`, `WorkspaceActivity`.
`WorkspaceMember` has a unique compound index on `(workspaceId, userId)` — one membership row per
person per workspace, enforced at the database level, not just in application logic.

## Verification

Every endpoint was exercised against the real, running MongoDB Atlas-backed backend (not mocked):
full CRUD, archive/restore, both invitation flows end-to-end (register → verify → accept/join),
ownership transfer, rank-based escalation blocks, and the 404 non-disclosure behavior. The frontend
was verified with `tsc --noEmit`, `eslint`, and a full `next build` all clean, plus the exact JSON
shape of every response the frontend's `workspace.service.ts` depends on (create, invite-link,
join-via-link, accept-invitation, transfer-ownership, list/statistics) checked against live curl
calls to confirm the TypeScript types match reality, not just the source code they were written from.

**Not verified**: the actual rendered UI in a browser. This environment has no browser-automation
tool available, so component/page correctness was checked by type-checking, linting, a production
build, and API-contract verification — not by visually confirming layout, responsiveness, or
interaction flows (modal open/close, dropdown search, crop-and-upload) actually work as intended on
screen. Recommend a manual pass through the Workspaces list → create → dashboard → members →
invitations → settings → invite-link/email-invite accept flow before treating this as fully done.
