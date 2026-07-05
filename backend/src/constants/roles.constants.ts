/**
 * Role hierarchy for RBAC. Higher rank = more privileged; `authorize`
 * middleware can gate a route on an exact role list, and services can
 * compare ranks for "at least X" checks without hardcoding role names.
 */
export const USER_ROLES = [
  'owner',
  'admin',
  'project_manager',
  'developer',
  'reporter',
  'guest',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_RANK: Record<UserRole, number> = {
  owner: 60,
  admin: 50,
  project_manager: 40,
  developer: 30,
  reporter: 20,
  guest: 10,
};

export const DEFAULT_ROLE: UserRole = 'developer';

/**
 * Fine-grained permissions, granted per role. Middleware checks these
 * (not raw roles) so a future custom-roles feature only has to change
 * this mapping, not every protected route.
 */
export const PERMISSIONS = [
  'user:manage',
  'project:create',
  'project:manage',
  'issue:create',
  'issue:edit',
  'issue:comment',
  'issue:view',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  owner: PERMISSIONS,
  admin: PERMISSIONS,
  project_manager: [
    'project:create',
    'project:manage',
    'issue:create',
    'issue:edit',
    'issue:comment',
    'issue:view',
  ],
  developer: ['issue:create', 'issue:edit', 'issue:comment', 'issue:view'],
  reporter: ['issue:create', 'issue:comment', 'issue:view'],
  guest: ['issue:view'],
};
