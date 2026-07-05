import type {
  IssueType,
  ProjectLifecycleStatus,
  ProjectMemberStatus,
  ProjectVisibility,
  StatusCategory,
} from '@/constants/project.constants';
import type { ProjectPermission, ProjectRole } from '@/constants/projectRoles.constants';
// Generic, workspace-agnostic pagination envelope — reused rather than
// duplicated (Phase 3 happened to define it in workspace.interface.ts first).
import type { CursorPageDto } from '@/interfaces/workspace.interface';

export type { CursorPageDto };

export interface ProjectDto {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  slug: string;
  description: string;
  iconUrl: string | null;
  coverImageUrl: string | null;
  colorTheme: string;
  visibility: ProjectVisibility;
  status: ProjectLifecycleStatus;
  startDate: string | null;
  endDate: string | null;
  defaultAssigneeId: string | null;
  defaultIssueType: IssueType;
  ownerId: string;
  templateKey: string | null;
  /** The calling user's role/permissions in THIS project — null for an implicit viewer (public/internal, no explicit membership). */
  myRole: ProjectRole | null;
  myPermissions: readonly ProjectPermission[];
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectStatisticsDto {
  membersCount: number;
  /** Placeholders until the Issues domain (Phase 5) exists. */
  totalIssues: number;
  completedIssues: number;
  openIssues: number;
  overdueIssues: number;
}

/**
 * Heuristic health indicator computed from the project's own dates/status
 * — a stand-in until Phase 5's issue completion rate can drive it for
 * real. See `project.service.ts#computeHealth`.
 */
export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';

export interface ProjectDeadlineDto {
  label: string;
  dueDate: string;
}

export interface ProjectDashboardDto {
  project: ProjectDto;
  statistics: ProjectStatisticsDto;
  health: ProjectHealth;
  recentActivity: ProjectActivityDto[];
  recentMembers: ProjectMemberDto[];
  upcomingDeadlines: ProjectDeadlineDto[];
  /** Null until Sprints exist. */
  sprintProgress: null;
}

interface MemberUserSummaryDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

export interface ProjectMemberDto {
  id: string;
  projectId: string;
  role: ProjectRole;
  status: ProjectMemberStatus;
  isFavorite: boolean;
  isPinned: boolean;
  joinedAt: string;
  user: MemberUserSummaryDto;
}

export interface ProjectLabelDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  description: string;
  usageCount: number;
  createdAt: string;
}

export interface ProjectStatusDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
}

export interface ProjectPriorityDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  order: number;
}

export interface ProjectActivityDto {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  actor: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
  createdAt: string;
}

export interface ProjectTemplateDto {
  key: string;
  name: string;
  description: string;
  icon: string;
  labelCount: number;
  statusCount: number;
}
