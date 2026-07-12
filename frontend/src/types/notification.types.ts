import type { CursorPage, UserSummary } from '@/types/issue.types';

/**
 * Phase 9 — hand-mirrored from the backend's
 * `interfaces/notification.interface.ts` + `constants/notification.constants.ts`
 * (no shared package, per this app's standing convention).
 */

export const NOTIFICATION_TYPES = [
  'issue_assigned',
  'issue_mention',
  'comment_mention',
  'issue_commented',
  'issue_updated',
  'issue_status_changed',
  'issue_priority_changed',
  'sprint_started',
  'sprint_completed',
  'project_added',
  'workspace_invitation',
  'member_joined',
  'member_left',
  'release_published',
  'announcement_published',
  'system',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_MODES = ['all', 'mentions_only', 'assigned_only', 'disabled'] as const;
export type NotificationMode = (typeof NOTIFICATION_MODES)[number];

export const DIGEST_FREQUENCIES = ['none', 'daily', 'weekly'] as const;
export type DigestFrequency = (typeof DIGEST_FREQUENCIES)[number];

export type NotificationEntityType =
  | 'issue'
  | 'comment'
  | 'sprint'
  | 'release'
  | 'project'
  | 'workspace'
  | 'announcement';

export type NotificationView = 'all' | 'unread' | 'read' | 'archived' | 'starred';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  actor: UserSummary | null;
  workspaceId: string | null;
  projectId: string | null;
  issueId: string | null;
  entityType: NotificationEntityType | null;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  isArchived: boolean;
  isStarred: boolean;
  createdAt: string;
}

export interface NotificationCounts {
  unread: number;
  read: number;
  archived: number;
  starred: number;
}

export interface NotificationPreference {
  id: string;
  workspaceId: string | null;
  projectId: string | null;
  mode: NotificationMode;
  channels: {
    inApp: boolean;
    email: boolean;
    push: boolean;
  };
  digest: DigestFrequency;
}

export const ACTIVITY_ACTIONS = [
  'issue.created',
  'issue.updated',
  'issue.status_changed',
  'issue.priority_changed',
  'comment.added',
  'attachment.uploaded',
  'member.added',
  'member.removed',
  'sprint.started',
  'sprint.completed',
  'board.updated',
  'project.updated',
  'workspace.updated',
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

export interface ActivityEntry {
  id: string;
  workspaceId: string;
  projectId: string | null;
  issueId: string | null;
  actor: UserSummary | null;
  action: ActivityAction;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface Announcement {
  id: string;
  workspaceId: string;
  author: UserSummary | null;
  title: string;
  body: string;
  isPinned: boolean;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MentionEntry {
  id: string;
  actor: UserSummary | null;
  workspaceId: string;
  projectId: string;
  issueId: string;
  commentId: string | null;
  snippet: string;
  createdAt: string;
}

export interface PresenceEntry {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string | null;
}

export interface InboxSummary {
  assignedCount: number;
  mentionCount: number;
  watchingCount: number;
  unreadCount: number;
  archivedCount: number;
  starredCount: number;
}

/** Light row for the Inbox "Watching" tab — enough to render and deep-link, nothing more. */
export interface WatchedIssueEntry {
  id: string;
  key: string;
  title: string;
  workspaceId: string;
  projectId: string;
  isArchived: boolean;
}

export type { CursorPage };
