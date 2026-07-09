import type {
  IssueReproducibility,
  IssueRelationType,
  IssueSeverity,
  IssueTimeLogType,
} from '@/constants/issue.constants';
import type { IssueType } from '@/constants/project.constants';
import type { CursorPageDto } from '@/interfaces/workspace.interface';

export type { CursorPageDto };

export interface UserSummaryDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

/**
 * `statusId`/`priorityId`/`labelIds` are returned as raw ids, NOT
 * resolved names — the frontend already loads a project's
 * `ProjectStatus`/`ProjectPriority`/`ProjectLabel` lists (Phase 4's
 * `useProjectStatuses`/`usePriorities`/`useProjectLabels`) to populate
 * filters and the create/edit form, so it can resolve name/color from
 * those same cached lists instead of this endpoint re-embedding them on
 * every issue in every list response. `assignee`/`reporter` ARE embedded
 * (not just ids) because they come from the workspace-wide `User`
 * collection, which nothing else on an issue-list page necessarily has
 * loaded yet.
 */
export interface IssueListItemDto {
  id: string;
  /** Needed even on the lightweight list DTO — the workspace-wide "My Issues" list spans several projects, and the frontend needs it to build each row's link. */
  projectId: string;
  key: string;
  sequenceNumber: number;
  title: string;
  type: IssueType;
  statusId: string;
  priorityId: string | null;
  labelIds: string[];
  assignee: UserSummaryDto | null;
  reporter: UserSummaryDto;
  epicId: string | null;
  parentIssueId: string | null;
  sprintId: string | null;
  storyPoints: number | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  commentCount: number;
  attachmentCount: number;
  watcherCount: number;
  subtaskCount: number;
  isArchived: boolean;
  isMerged: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IssueDto extends IssueListItemDto {
  workspaceId: string;
  description: Record<string, unknown> | null;
  descriptionText: string;
  originalEstimateMinutes: number | null;
  remainingEstimateMinutes: number | null;
  environment: string;
  version: string;
  fixVersion: string;
  severity: IssueSeverity | null;
  reproducibility: IssueReproducibility | null;
  customFields: Record<string, unknown>;
  mergedIntoIssueId: string | null;
  archivedAt: string | null;
  /** Total minutes across every `IssueTimeLog` row — resolved by the service, not stored on the Issue itself. */
  loggedMinutes: number;
}

export interface IssueCommentDto {
  id: string;
  issueId: string;
  parentCommentId: string | null;
  body: Record<string, unknown>;
  mentionedUserIds: string[];
  attachmentIds: string[];
  reactions: Array<{ emoji: string; userIds: string[] }>;
  isPinned: boolean;
  isResolved: boolean;
  resolvedBy: string | null;
  resolvedAt: string | null;
  isEdited: boolean;
  author: UserSummaryDto;
  createdAt: string;
  updatedAt: string;
}

export interface IssueAttachmentDto {
  id: string;
  issueId: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  previousVersionId: string | null;
  isLatest: boolean;
  uploader: UserSummaryDto;
  createdAt: string;
}

export interface IssueWatcherDto {
  id: string;
  user: UserSummaryDto;
  createdAt: string;
}

export interface IssueRelationDto {
  id: string;
  type: IssueRelationType;
  relatedIssue: { id: string; key: string; title: string; type: IssueType; statusId: string };
  createdAt: string;
}

export interface ChecklistItemDto {
  id: string;
  text: string;
  isDone: boolean;
  order: number;
  parentItemId: string | null;
  completedBy: string | null;
  completedAt: string | null;
}

export interface IssueChecklistDto {
  id: string;
  issueId: string;
  title: string;
  order: number;
  items: ChecklistItemDto[];
  doneCount: number;
  totalCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface IssueTimeLogDto {
  id: string;
  issueId: string;
  type: IssueTimeLogType;
  minutes: number | null;
  startedAt: string | null;
  stoppedAt: string | null;
  description: string;
  loggedAt: string;
  user: UserSummaryDto;
  createdAt: string;
}

export interface IssueActivityDto {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  actor: UserSummaryDto | null;
  createdAt: string;
}

export interface IssueHistoryChangeDto {
  field: string;
  oldValueDisplay: string | null;
  newValueDisplay: string | null;
}

export interface IssueHistoryDto {
  id: string;
  changes: IssueHistoryChangeDto[];
  actor: UserSummaryDto | null;
  createdAt: string;
}

export interface IssueStatsDto {
  total: number;
  open: number;
  completed: number;
  overdue: number;
  blocked: number;
}
