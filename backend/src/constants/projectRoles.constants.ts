/**
 * Project-scoped role hierarchy — a THIRD, independent role system
 * alongside the global `UserRole` (roles.constants.ts) and the
 * workspace-scoped `WorkspaceRole` (workspaceRoles.constants.ts). A
 * workspace member's project role only governs what they can do *inside
 * one specific project*, and differs per project (Manager on one,
 * Guest on another) — exactly the same reasoning that kept workspace
 * roles separate from the global role in Phase 3.
 */
export const PROJECT_ROLES = ['owner', 'manager', 'developer', 'qa', 'reporter', 'guest'] as const;

export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const PROJECT_ROLE_RANK: Record<ProjectRole, number> = {
  owner: 60,
  manager: 50,
  developer: 40,
  qa: 30,
  reporter: 20,
  guest: 10,
};

export const DEFAULT_PROJECT_ROLE: ProjectRole = 'developer';

/**
 * `workflow:manage`/`board:manage`/`sprint:manage` are placeholders
 * consumed by later phases (Boards/Sprints/Workflows don't exist yet) —
 * defining them now means those phases only need to add routes, not
 * redesign the permission model. Same pattern as Phase 3's
 * `project:*`/`issue:*` placeholders in `WORKSPACE_PERMISSIONS`.
 *
 * The `issue:*` permissions were filled in for real in Phase 5 — Issue
 * Management doesn't get a fourth independent role system; it's gated by
 * these same `ProjectMember.role` permissions (see
 * `docs/phase-5-issues.md`). `issue:delete` is intentionally narrower
 * than `issue:edit` (only manager+ can hard-delete; any editor can
 * update fields) — matches the rank gap between `manager` and
 * `developer`/`qa` below.
 *
 * `board:manage` was filled in for real in Phase 6 (create/edit/archive/
 * delete a board, manage its columns, manage shared saved filters) —
 * Boards don't get a fourth independent role system either. `board:move_issue`
 * is a NEW, deliberately narrower permission added in Phase 6: dragging a
 * card between columns is a much lower bar than restructuring the board
 * itself, so it's granted down to `reporter` (everyone who can create/
 * comment on issues can also triage them on the board) while `board:manage`
 * stays at qa/developer/manager/owner — see docs/phase-6-boards.md.
 *
 * `sprint:manage` is filled in for real in Phase 7 (full sprint lifecycle
 * — create/edit/delete/archive/duplicate/start/complete/reopen/cancel —
 * plus Release/Version management and configuring a Retrospective).
 * `sprint:plan` is a NEW, deliberately narrower permission mirroring
 * `board:move_issue`'s reasoning exactly: moving issues between the
 * backlog and a sprint during planning is a much lower bar than the
 * sprint lifecycle actions above, so it's granted down to `reporter`.
 * Participating in a Retrospective (adding/voting on items) or
 * submitting a daily Standup entry needs no permission beyond
 * `project:view` at all — see `docs/phase-7-sprints.md`.
 */
export const PROJECT_PERMISSIONS = [
  'project:view',
  'project:edit',
  'project:delete',
  'member:manage',
  'settings:manage',
  'workflow:manage',
  'board:manage',
  'board:move_issue',
  'sprint:manage',
  'sprint:plan',
  'issue:create',
  'issue:edit',
  'issue:delete',
  'issue:assign',
  'issue:comment',
  'issue:upload',
  'issue:log_time',
  'issue:manage_watchers',
] as const;

export type ProjectPermission = (typeof PROJECT_PERMISSIONS)[number];

export const PROJECT_ROLE_PERMISSIONS: Record<ProjectRole, readonly ProjectPermission[]> = {
  owner: PROJECT_PERMISSIONS,
  manager: [
    'project:view',
    'project:edit',
    'member:manage',
    'settings:manage',
    'workflow:manage',
    'board:manage',
    'board:move_issue',
    'sprint:manage',
    'sprint:plan',
    'issue:create',
    'issue:edit',
    'issue:delete',
    'issue:assign',
    'issue:comment',
    'issue:upload',
    'issue:log_time',
    'issue:manage_watchers',
  ],
  developer: [
    'project:view',
    'project:edit',
    'board:manage',
    'board:move_issue',
    'sprint:manage',
    'sprint:plan',
    'issue:create',
    'issue:edit',
    'issue:assign',
    'issue:comment',
    'issue:upload',
    'issue:log_time',
    'issue:manage_watchers',
  ],
  qa: [
    'project:view',
    'board:manage',
    'board:move_issue',
    'sprint:manage',
    'sprint:plan',
    'issue:create',
    'issue:edit',
    'issue:assign',
    'issue:comment',
    'issue:upload',
    'issue:log_time',
    'issue:manage_watchers',
  ],
  reporter: [
    'project:view',
    'board:move_issue',
    'sprint:plan',
    'issue:create',
    'issue:comment',
    'issue:upload',
    'issue:manage_watchers',
  ],
  guest: ['project:view', 'issue:comment'],
};

/**
 * Granted to a workspace member viewing a `public`/`internal` project
 * they have no explicit `ProjectMember` row for — view-only, no edit
 * rights. See `middlewares/projectAccess.middleware.ts`.
 */
export const IMPLICIT_VIEWER_PERMISSIONS: readonly ProjectPermission[] = ['project:view'];
