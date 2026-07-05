import type {
  MemberStatus,
  WorkspaceIndustry,
  WorkspaceSize,
  WorkspaceVisibility,
} from '@/constants/workspace.constants';
import type { WorkspacePermission, WorkspaceRole } from '@/constants/workspaceRoles.constants';

export interface WorkspaceDto {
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
  /** The calling user's role/permissions in THIS workspace — lets the frontend gate UI without a second lookup. */
  myRole: WorkspaceRole;
  myPermissions: readonly WorkspacePermission[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceStatisticsDto {
  membersCount: number;
  /** Placeholder until the Projects domain (Phase 4) exists. */
  projectsCount: number;
  /** Placeholder until the Issues domain (Phase 4+) exists. */
  issuesCount: number;
  /** Placeholder until file/attachment storage tracking exists. */
  storageUsedBytes: number;
}

interface MemberUserSummaryDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

export interface WorkspaceMemberDto {
  id: string;
  workspaceId: string;
  role: WorkspaceRole;
  status: MemberStatus;
  joinedAt: string;
  user: MemberUserSummaryDto;
}

export interface WorkspaceInvitationDto {
  id: string;
  workspaceId: string;
  email: string;
  role: WorkspaceRole;
  status: string;
  expiresAt: string;
  invitedBy: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
}

export interface WorkspaceInviteLinkDto {
  url: string;
  role: WorkspaceRole;
  expiresAt: string | null;
}

export interface WorkspaceActivityDto {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  actor: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
  createdAt: string;
}

export interface CursorPageDto<T> {
  items: T[];
  nextCursor: string | null;
}
