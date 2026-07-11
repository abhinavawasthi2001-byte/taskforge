// Generic, resource-agnostic pagination envelope — reused rather than
// duplicated (Phase 3 happened to define it in workspace.types.ts first).
import type { CursorPage } from '@/types/workspace.types';

export type { CursorPage };

export const PROJECT_ROLES = ['owner', 'manager', 'developer', 'qa', 'reporter', 'guest'] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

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

/** Every role a member/add-member form can assign — 'owner' is excluded, matching the backend. */
export const ASSIGNABLE_PROJECT_ROLES = PROJECT_ROLES.filter(
  (role): role is Exclude<ProjectRole, 'owner'> => role !== 'owner',
);

export const PROJECT_VISIBILITIES = ['public', 'private', 'internal'] as const;
export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];

export const PROJECT_LIFECYCLE_STATUSES = ['planning', 'active', 'completed', 'archived'] as const;
export type ProjectLifecycleStatus = (typeof PROJECT_LIFECYCLE_STATUSES)[number];

export const PROJECT_MEMBER_STATUSES = ['active', 'suspended'] as const;
export type ProjectMemberStatus = (typeof PROJECT_MEMBER_STATUSES)[number];

export const STATUS_CATEGORIES = ['todo', 'in_progress', 'done', 'blocked', 'cancelled'] as const;
export type StatusCategory = (typeof STATUS_CATEGORIES)[number];

export const ISSUE_TYPES = [
  'task',
  'bug',
  'story',
  'epic',
  'subtask',
  'spike',
  'improvement',
  'research',
  'hotfix',
  'feature_request',
  'support',
] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];

export type ProjectListFilter =
  'all' | 'my' | 'favorites' | 'pinned' | 'active' | 'planning' | 'completed' | 'archived';

export type ProjectSort = 'recent_created' | 'recent_updated' | 'alphabetical';

/** Mirrors the backend's ProjectDto exactly. */
export interface Project {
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
  myRole: ProjectRole | null;
  myPermissions: ProjectPermission[];
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectStatistics {
  membersCount: number;
  totalIssues: number;
  completedIssues: number;
  openIssues: number;
  overdueIssues: number;
}

export type ProjectHealth = 'on_track' | 'at_risk' | 'off_track';

export interface ProjectDeadline {
  label: string;
  dueDate: string;
}

export interface ProjectDashboard {
  project: Project;
  statistics: ProjectStatistics;
  health: ProjectHealth;
  recentActivity: ProjectActivity[];
  recentMembers: ProjectMember[];
  upcomingDeadlines: ProjectDeadline[];
  sprintProgress: null;
}

export interface ProjectMemberUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  role: ProjectRole;
  status: ProjectMemberStatus;
  isFavorite: boolean;
  isPinned: boolean;
  joinedAt: string;
  user: ProjectMemberUserSummary;
}

export interface ProjectLabel {
  id: string;
  projectId: string;
  name: string;
  color: string;
  description: string;
  usageCount: number;
  createdAt: string;
}

export interface ProjectStatusItem {
  id: string;
  projectId: string;
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
}

export interface ProjectPriority {
  id: string;
  projectId: string;
  name: string;
  color: string;
  order: number;
}

/** Phase 7 — structurally identical to `ProjectLabel`/`ProjectPriority` above, a per-project "Fix Version"/"Affected Version" taxonomy. */
export interface ProjectVersion {
  id: string;
  projectId: string;
  name: string;
  description: string;
  releaseId: string | null;
  isReleased: boolean;
  releaseDate: string | null;
  order: number;
  issueCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectActivity {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  actor: { id: string; firstName: string; lastName: string; avatarUrl: string | null } | null;
  createdAt: string;
}

export interface ProjectTemplate {
  key: string;
  name: string;
  description: string;
  icon: string;
  labelCount: number;
  statusCount: number;
}
