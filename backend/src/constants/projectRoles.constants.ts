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
 */
export const PROJECT_PERMISSIONS = [
  'project:view',
  'project:edit',
  'project:delete',
  'member:manage',
  'settings:manage',
  'workflow:manage',
  'board:manage',
  'sprint:manage',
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
    'sprint:manage',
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
