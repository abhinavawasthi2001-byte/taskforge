import type {
  ActivityAction,
  DigestFrequency,
  NotificationEntityType,
  NotificationMode,
  NotificationType,
} from '@/constants/notification.constants';
import type { UserSummaryDto } from '@/interfaces/issue.interface';

/**
 * Phase 9 public DTO shapes — Notifications, Preferences, Activity feed,
 * Announcements, Mentions, Presence, Inbox. Mirrored by hand on the
 * frontend in `types/notification.types.ts` (no shared package, per this
 * app's standing convention).
 */

export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  actor: UserSummaryDto | null;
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

export interface NotificationCountsDto {
  unread: number;
  read: number;
  archived: number;
  starred: number;
}

export interface NotificationPreferenceDto {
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

export interface ActivityDto {
  id: string;
  workspaceId: string;
  projectId: string | null;
  issueId: string | null;
  actor: UserSummaryDto | null;
  action: ActivityAction;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AnnouncementDto {
  id: string;
  workspaceId: string;
  author: UserSummaryDto | null;
  title: string;
  body: string;
  isPinned: boolean;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MentionDto {
  id: string;
  actor: UserSummaryDto | null;
  workspaceId: string;
  projectId: string;
  issueId: string;
  commentId: string | null;
  snippet: string;
  createdAt: string;
}

/** Presence is served from the in-memory registry (never persisted) — `lastSeenAt` is null for a user this server process hasn't seen since boot. */
export interface PresenceEntryDto {
  userId: string;
  isOnline: boolean;
  lastSeenAt: string | null;
}

/** The Inbox page's tab badges — each is a filtered count over the caller's own notifications/mentions/watch list. */
export interface InboxSummaryDto {
  assignedCount: number;
  mentionCount: number;
  watchingCount: number;
  unreadCount: number;
  archivedCount: number;
  starredCount: number;
}
