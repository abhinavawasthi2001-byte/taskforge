// Generic, resource-agnostic pagination envelope — already defined once in workspace.types.ts.
import type { IssueType } from '@/types/project.types';
import type { CursorPage } from '@/types/workspace.types';

export type { CursorPage };

export const ISSUE_RELATION_TYPES = [
  'blocks',
  'blocked_by',
  'duplicates',
  'duplicated_by',
  'depends_on',
  'depended_on_by',
  'relates_to',
] as const;
export type IssueRelationType = (typeof ISSUE_RELATION_TYPES)[number];

export const ISSUE_TIME_LOG_TYPES = ['manual', 'timer'] as const;
export type IssueTimeLogType = (typeof ISSUE_TIME_LOG_TYPES)[number];

export const ISSUE_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type IssueSeverity = (typeof ISSUE_SEVERITIES)[number];

export const ISSUE_REPRODUCIBILITIES = [
  'always',
  'sometimes',
  'rarely',
  'unable_to_reproduce',
] as const;
export type IssueReproducibility = (typeof ISSUE_REPRODUCIBILITIES)[number];

export const ISSUE_LIST_FILTERS = [
  'all',
  'my_issues',
  'assigned_to_me',
  'reported_by_me',
  'open',
  'closed',
  'completed',
  'overdue',
  'blocked',
  'high_priority',
  'recently_updated',
] as const;
export type IssueListFilter = (typeof ISSUE_LIST_FILTERS)[number];

export const ISSUE_SORTS = [
  'recent_created',
  'recent_updated',
  'due_date',
  'priority',
  'status',
  'story_points',
] as const;
export type IssueSort = (typeof ISSUE_SORTS)[number];

export const ISSUE_VIEW_MODES = ['table', 'list', 'compact'] as const;
export type IssueViewMode = (typeof ISSUE_VIEW_MODES)[number];

/** TipTap ProseMirror JSON document — treated as an opaque blob everywhere outside the editor itself. */
export type RichTextDoc = Record<string, unknown>;

export interface UserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

/** Mirrors the backend's `IssueListItemDto` exactly. */
export interface IssueListItem {
  id: string;
  projectId: string;
  key: string;
  sequenceNumber: number;
  title: string;
  type: IssueType;
  statusId: string;
  priorityId: string | null;
  labelIds: string[];
  assignee: UserSummary | null;
  reporter: UserSummary;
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

/** Mirrors the backend's `IssueDto` exactly. */
export interface Issue extends IssueListItem {
  workspaceId: string;
  description: RichTextDoc | null;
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
  loggedMinutes: number;
}

export interface IssueComment {
  id: string;
  issueId: string;
  parentCommentId: string | null;
  body: RichTextDoc;
  mentionedUserIds: string[];
  attachmentIds: string[];
  reactions: Array<{ emoji: string; userIds: string[] }>;
  isPinned: boolean;
  isResolved: boolean;
  resolvedBy: string | null;
  resolvedAt: string | null;
  isEdited: boolean;
  author: UserSummary;
  createdAt: string;
  updatedAt: string;
}

export interface IssueAttachment {
  id: string;
  issueId: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  previousVersionId: string | null;
  isLatest: boolean;
  uploader: UserSummary;
  createdAt: string;
}

export interface IssueWatcher {
  id: string;
  user: UserSummary;
  createdAt: string;
}

export interface IssueRelation {
  id: string;
  type: IssueRelationType;
  relatedIssue: { id: string; key: string; title: string; type: IssueType; statusId: string };
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  isDone: boolean;
  order: number;
  parentItemId: string | null;
  completedBy: string | null;
  completedAt: string | null;
}

export interface IssueChecklist {
  id: string;
  issueId: string;
  title: string;
  order: number;
  items: ChecklistItem[];
  doneCount: number;
  totalCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface IssueTimeLog {
  id: string;
  issueId: string;
  type: IssueTimeLogType;
  minutes: number | null;
  startedAt: string | null;
  stoppedAt: string | null;
  description: string;
  loggedAt: string;
  user: UserSummary;
  createdAt: string;
}

export interface IssueActivity {
  id: string;
  action: string;
  metadata: Record<string, unknown>;
  actor: UserSummary | null;
  createdAt: string;
}

export interface IssueHistoryChange {
  field: string;
  oldValueDisplay: string | null;
  newValueDisplay: string | null;
}

export interface IssueHistoryEntry {
  id: string;
  changes: IssueHistoryChange[];
  actor: UserSummary | null;
  createdAt: string;
}

export interface IssueStats {
  total: number;
  open: number;
  completed: number;
  overdue: number;
  blocked: number;
}

export interface BulkActionResult {
  succeeded: string[];
  failed: Array<{ issueId: string; error: string }>;
}
