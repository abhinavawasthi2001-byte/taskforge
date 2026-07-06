import type { CursorPage } from '@/types/workspace.types';
import type { IssueType } from '@/types/project.types';

export type { CursorPage };

export interface Issue {
  id: string;
  workspaceId: string;
  projectId: string;
  key: string;
  number: number;
  title: string;
  description: string;
  issueType: IssueType;
  priorityId: string;
  statusId: string;
  assigneeId: string | null;
  reporterId: string;
  sprintId: string | null;
  epicId: string | null;
  parentId: string | null;
  storyPoints: number | null;
  originalEstimate: number | null;
  remainingEstimate: number | null;
  startDate: string | null;
  dueDate: string | null;
  completedAt: string | null;
  labels: string[];
  environment: string | null;
  version: string | null;
  fixVersion: string | null;
  severity: string | null;
  reproducibility: string | null;
  customFields: Record<string, unknown>;
  isArchived: boolean;
  activeTimerStartedAt: string | null;
  activeTimerUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IssueComment {
  id: string;
  issueId: string;
  author: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    avatarUrl: string | null;
  };
  content: string;
  parentId: string | null;
  isPinned: boolean;
  isResolved: boolean;
  attachments: string[];
  mentions: string[];
  emojiReactions: Record<string, string[]>;
  createdAt: string;
  updatedAt: string;
}

export interface IssueAttachment {
  id: string;
  issueId: string;
  commentId: string | null;
  uploader: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatarUrl: string | null;
  } | null;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  fileUrl: string;
  version: number;
  originalAttachmentId: string | null;
  createdAt: string;
}

export interface IssueWatcher {
  id: string;
  issueId: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    avatarUrl: string | null;
  };
  createdAt: string;
}

export interface IssueRelation {
  id: string;
  issueId: string;
  relatedIssueId: string;
  type: string;
  createdAt: string;
}

export interface IssueChecklist {
  id: string;
  issueId: string;
  title: string;
  isCompleted: boolean;
  order: number;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IssueTimeLog {
  id: string;
  issueId: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatarUrl: string | null;
  } | null;
  timeSpentSeconds: number;
  description: string | null;
  loggedAt: string;
  createdAt: string;
}

export interface IssueActivity {
  id: string;
  issueId: string;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatarUrl: string | null;
  } | null;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface IssueHistory {
  id: string;
  issueId: string;
  actor: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatarUrl: string | null;
  } | null;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  oldValueLabel: string | null;
  newValueLabel: string | null;
  createdAt: string;
}

export interface EpicProgress {
  total: number;
  completed: number;
  pointsTotal: number;
  pointsCompleted: number;
  startDate: string | null;
  dueDate: string | null;
  memberIds: string[];
}
