export const WORKSPACE_ROLES = [
  'owner',
  'admin',
  'project_manager',
  'developer',
  'reporter',
  'guest',
] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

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

export const WORKSPACE_VISIBILITIES = ['public', 'private'] as const;
export type WorkspaceVisibility = (typeof WORKSPACE_VISIBILITIES)[number];

export const WORKSPACE_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'] as const;
export type WorkspaceSize = (typeof WORKSPACE_SIZES)[number];

export const WORKSPACE_INDUSTRIES = [
  'software',
  'finance',
  'healthcare',
  'education',
  'retail',
  'manufacturing',
  'media',
  'government',
  'nonprofit',
  'other',
] as const;
export type WorkspaceIndustry = (typeof WORKSPACE_INDUSTRIES)[number];

export const MEMBER_STATUSES = ['active', 'suspended'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const INVITATION_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'expired',
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

/** Every role a member/invite can be assigned via a generic form — 'owner' is excluded, matching the backend. */
export const INVITEABLE_ROLES = WORKSPACE_ROLES.filter(
  (role): role is Exclude<WorkspaceRole, 'owner'> => role !== 'owner',
);

export type WorkspaceListFilter = 'active' | 'archived' | 'owned' | 'joined';

/** Mirrors the backend's WorkspaceDto exactly. */
export interface Workspace {
  id: string;
  name: string;
  slug: string;
  description: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  timezone: string;
  country: string;
  industry: WorkspaceIndustry;
  size: WorkspaceSize;
  website: string;
  colorTheme: string;
  visibility: WorkspaceVisibility;
  ownerId: string;
  isArchived: boolean;
  archivedAt: string | null;
  myRole: WorkspaceRole;
  myPermissions: WorkspacePermission[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceStatistics {
  membersCount: number;
  projectsCount: number;
  issuesCount: number;
  storageUsedBytes: number;
}

export interface WorkspaceMemberUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

export interface WorkspaceMember {
  id: string;
  workspaceId: string;
  role: WorkspaceRole;
  status: MemberStatus;
  joinedAt: string;
  user: WorkspaceMemberUserSummary;
}

export interface WorkspaceInvitation {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  expiresAt: string;
  invitedBy: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
}

export interface WorkspaceInviteLink {
  url: string;
  role: WorkspaceRole;
  expiresAt: string | null;
}

export interface WorkspaceActivity {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  actor: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
  createdAt: string;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface InviteSummary {
  sent: WorkspaceInvitation[];
  skipped: { email: string; reason: string }[];
}
