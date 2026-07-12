import type {
  ActivityDto,
  AnnouncementDto,
  MentionDto,
  NotificationDto,
  NotificationPreferenceDto,
} from '@/interfaces/notification.interface';
import type { UserSummaryDto } from '@/interfaces/issue.interface';
import type { IActivity } from '@/models/activity.model';
import type { IAnnouncement } from '@/models/announcement.model';
import type { IMention } from '@/models/mention.model';
import type { INotification } from '@/models/notification.model';
import type { INotificationPreference } from '@/models/notificationPreference.model';
import type { Types } from 'mongoose';

/**
 * The shape a `.populate('xxxUserId', 'firstName lastName email avatarUrl')`
 * yields. Every mapper here tolerates a null/unpopulated actor (deleted
 * user) rather than crashing a whole feed page on one orphaned row.
 */
export interface PopulatedActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email?: string;
  avatarUrl: string | null;
}

export type WithActor<T, K extends keyof T> = Omit<T, K> & Record<K, PopulatedActor | null>;

function toActorSummary(actor: PopulatedActor | null): UserSummaryDto | null {
  if (!actor || !actor._id) return null;
  return {
    id: actor._id.toString(),
    firstName: actor.firstName,
    lastName: actor.lastName,
    email: actor.email ?? '',
    avatarUrl: actor.avatarUrl,
  };
}

export function toNotificationDto(row: WithActor<INotification, 'actorUserId'>): NotificationDto {
  return {
    id: row._id.toString(),
    type: row.type,
    title: row.title,
    body: row.body,
    actor: toActorSummary(row.actorUserId),
    workspaceId: row.workspaceId?.toString() ?? null,
    projectId: row.projectId?.toString() ?? null,
    issueId: row.issueId?.toString() ?? null,
    entityType: row.entityType,
    entityId: row.entityId?.toString() ?? null,
    isRead: row.isRead,
    readAt: row.readAt ? row.readAt.toISOString() : null,
    isArchived: row.isArchived,
    isStarred: row.isStarred,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toNotificationPreferenceDto(
  row: INotificationPreference,
): NotificationPreferenceDto {
  return {
    id: row._id.toString(),
    workspaceId: row.workspaceId?.toString() ?? null,
    projectId: row.projectId?.toString() ?? null,
    mode: row.mode,
    channels: {
      inApp: row.channels.inApp,
      email: row.channels.email,
      push: row.channels.push,
    },
    digest: row.digest,
  };
}

export function toActivityDto(row: WithActor<IActivity, 'actorUserId'>): ActivityDto {
  return {
    id: row._id.toString(),
    workspaceId: row.workspaceId.toString(),
    projectId: row.projectId?.toString() ?? null,
    issueId: row.issueId?.toString() ?? null,
    actor: toActorSummary(row.actorUserId),
    action: row.action,
    metadata: row.metadata ?? {},
    createdAt: row.createdAt.toISOString(),
  };
}

export function toAnnouncementDto(row: WithActor<IAnnouncement, 'authorUserId'>): AnnouncementDto {
  return {
    id: row._id.toString(),
    workspaceId: row.workspaceId.toString(),
    author: toActorSummary(row.authorUserId),
    title: row.title,
    body: row.body,
    isPinned: row.isPinned,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toMentionDto(row: WithActor<IMention, 'actorUserId'>): MentionDto {
  return {
    id: row._id.toString(),
    actor: toActorSummary(row.actorUserId),
    workspaceId: row.workspaceId.toString(),
    projectId: row.projectId.toString(),
    issueId: row.issueId.toString(),
    commentId: row.commentId?.toString() ?? null,
    snippet: row.snippet,
    createdAt: row.createdAt.toISOString(),
  };
}
