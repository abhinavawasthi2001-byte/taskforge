/**
 * Workspace-scoped role hierarchy — deliberately separate from the global
 * `UserRole` in `roles.constants.ts`. A user's global role is about
 * platform-level capability; their workspace role (stored on
 * `WorkspaceMember`) governs what they can do *inside a specific
 * workspace*, and differs per workspace (Owner in one, Guest in another).
 */
export const WORKSPACE_ROLES = [
  'owner',
  'admin',
  'project_manager',
  'developer',
  'reporter',
  'guest',
] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const WORKSPACE_ROLE_RANK: Record<WorkspaceRole, number> = {
  owner: 60,
  admin: 50,
  project_manager: 40,
  developer: 30,
  reporter: 20,
  guest: 10,
};

export const DEFAULT_WORKSPACE_ROLE: WorkspaceRole = 'developer';

/**
 * Permission domain for workspace-scoped actions. `project:*`/`issue:*`
 * are placeholders consumed by later phases (Projects/Issues don't exist
 * yet) — defining them now means those phases only need to add routes,
 * not redesign the permission model.
 */
export const WORKSPACE_PERMISSIONS = [
  'workspace:manage',
  'workspace:delete',
  'member:invite',
  'member:manage',
  'project:manage',
  'project:view',
  'issue:create',
  'issue:edit',
  'issue:view',
] as const;

export type WorkspacePermission = (typeof WORKSPACE_PERMISSIONS)[number];

export const WORKSPACE_ROLE_PERMISSIONS: Record<WorkspaceRole, readonly WorkspacePermission[]> = {
  owner: WORKSPACE_PERMISSIONS,
  admin: [
    'workspace:manage',
    'member:invite',
    'member:manage',
    'project:manage',
    'project:view',
    'issue:create',
    'issue:edit',
    'issue:view',
  ],
  project_manager: ['project:manage', 'project:view', 'issue:create', 'issue:edit', 'issue:view'],
  developer: ['issue:create', 'issue:edit', 'issue:view', 'project:view'],
  reporter: ['issue:create', 'issue:view', 'project:view'],
  guest: ['issue:view', 'project:view'],
};
