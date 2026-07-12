import { Types } from 'mongoose';

import {
  ASSIGNED_NOTIFICATION_TYPES,
  MENTION_NOTIFICATION_TYPES,
  type NotificationEntityType,
  type NotificationType,
} from '@/constants/notification.constants';
import type {
  InboxSummaryDto,
  NotificationCountsDto,
  NotificationDto,
  NotificationPreferenceDto,
} from '@/interfaces/notification.interface';
import type { CursorPageDto } from '@/interfaces/issue.interface';
import type { INotificationPreference } from '@/models/notificationPreference.model';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { mentionRepository } from '@/repositories/mention.repository';
import {
  notificationRepository,
  type NotificationListFilters,
} from '@/repositories/notification.repository';
import { notificationPreferenceRepository } from '@/repositories/notificationPreference.repository';
import { userRepository } from '@/repositories/user.repository';
import { emailService } from '@/services/email.service';
import { emitToUser } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { logger } from '@/utils/logger.util';
import {
  toNotificationDto,
  toNotificationPreferenceDto,
  type PopulatedActor,
} from '@/utils/notificationMapper.util';

export interface DispatchInput {
  /** Callers pre-compute the audience (watchers, members, mentioned users) — the dispatcher's job is gating + delivery, not audience discovery. */
  recipientIds: string[];
  actorUserId: string | null;
  type: NotificationType;
  title: string;
  body?: string;
  workspaceId?: string | null;
  projectId?: string | null;
  issueId?: string | null;
  entityType?: NotificationEntityType | null;
  entityId?: string | null;
  /** Deep link for the email channel — omitted means "in-app/push only" (e.g. digest-worthy noise that shouldn't email). */
  emailUrl?: string;
}

interface EffectivePreference {
  mode: INotificationPreference['mode'];
  channels: INotificationPreference['channels'];
}

const DEFAULT_PREFERENCE: EffectivePreference = {
  mode: 'all',
  channels: { inApp: true, email: true, push: true },
};

/**
 * Most-specific-wins scope resolution: a project-scoped row beats a
 * workspace-scoped row beats the global row beats the built-in default.
 * Ties can't happen — the unique (user, workspace, project) index allows
 * one row per scope.
 */
function resolveEffectivePreference(
  rows: INotificationPreference[],
  userId: string,
  workspaceId: string | null,
  projectId: string | null,
): EffectivePreference {
  const mine = rows.filter((row) => row.userId.toString() === userId);
  const byScope = (predicate: (row: INotificationPreference) => boolean) => mine.find(predicate);

  const match =
    (projectId &&
      byScope((row) => row.projectId !== null && row.projectId.toString() === projectId)) ||
    (workspaceId &&
      byScope(
        (row) =>
          row.projectId === null &&
          row.workspaceId !== null &&
          row.workspaceId.toString() === workspaceId,
      )) ||
    byScope((row) => row.workspaceId === null && row.projectId === null);

  return match ? { mode: match.mode, channels: match.channels } : DEFAULT_PREFERENCE;
}

function modeAllows(mode: EffectivePreference['mode'], type: NotificationType): boolean {
  switch (mode) {
    case 'disabled':
      return false;
    case 'mentions_only':
      return MENTION_NOTIFICATION_TYPES.includes(type);
    case 'assigned_only':
      return ASSIGNED_NOTIFICATION_TYPES.includes(type);
    default:
      return true;
  }
}

function toObjectIdOrNull(value: string | null | undefined): Types.ObjectId | null {
  return value ? new Types.ObjectId(value) : null;
}

export const notificationService = {
  /**
   * The single dispatch pipeline every Phase 9 hook point calls:
   * dedupe/drop-actor → per-recipient preference gating → batch-insert
   * in-app rows → live `notification:new` to each recipient's user room
   * (which also drives the browser-push channel client-side) → best-effort
   * email. Fire-and-forget from callers' perspective: a delivery failure
   * logs and never fails the request that triggered it (same contract as
   * every outbound email since Phase 2).
   */
  async dispatch(input: DispatchInput): Promise<void> {
    try {
      const recipients = [...new Set(input.recipientIds)].filter(
        (id) => id !== input.actorUserId && Types.ObjectId.isValid(id),
      );
      if (recipients.length === 0) return;

      const workspaceId = input.workspaceId ?? null;
      const projectId = input.projectId ?? null;

      const preferenceRows = await notificationPreferenceRepository.listForDispatch(
        recipients.map((id) => new Types.ObjectId(id)),
        toObjectIdOrNull(workspaceId),
        toObjectIdOrNull(projectId),
      );

      const gated = recipients
        .map((userId) => ({
          userId,
          preference: resolveEffectivePreference(preferenceRows, userId, workspaceId, projectId),
        }))
        .filter(({ preference }) => modeAllows(preference.mode, input.type));
      if (gated.length === 0) return;

      const actor = input.actorUserId ? await userRepository.findById(input.actorUserId) : null;
      const actorPopulated: PopulatedActor | null = actor
        ? {
            _id: actor._id,
            firstName: actor.firstName,
            lastName: actor.lastName,
            email: actor.email,
            avatarUrl: actor.avatarUrl,
          }
        : null;

      const inAppRecipients = gated.filter(({ preference }) => preference.channels.inApp);
      const created = await notificationRepository.createMany(
        inAppRecipients.map(({ userId }) => ({
          userId: new Types.ObjectId(userId),
          type: input.type,
          title: input.title,
          body: input.body ?? '',
          actorUserId: toObjectIdOrNull(input.actorUserId),
          workspaceId: toObjectIdOrNull(workspaceId),
          projectId: toObjectIdOrNull(projectId),
          issueId: toObjectIdOrNull(input.issueId),
          entityType: input.entityType ?? null,
          entityId: toObjectIdOrNull(input.entityId),
        })),
      );

      for (const row of created) {
        const dto = toNotificationDto(
          Object.assign(row.toObject(), { actorUserId: actorPopulated }),
        );
        emitToUser(row.userId.toString(), 'notification:new', dto);
      }

      if (input.emailUrl) {
        const emailRecipients = gated.filter(({ preference }) => preference.channels.email);
        if (emailRecipients.length > 0) {
          const users = await userRepository.findManyByIds(
            emailRecipients.map(({ userId }) => userId),
          );
          await Promise.all(
            users.map((user) =>
              emailService
                .sendNotificationEmail(user.email, input.title, input.body ?? '', input.emailUrl!)
                .catch(() => undefined),
            ),
          );
        }
      }
    } catch (error) {
      logger.error('Notification dispatch failed', error);
    }
  },

  async list(
    userId: string,
    filters: Omit<NotificationListFilters, 'limit'> & { limit?: number },
  ): Promise<CursorPageDto<NotificationDto>> {
    const page = await notificationRepository.listForUser(userId, {
      ...filters,
      limit: resolveLimit(filters.limit),
    });
    return { items: page.items.map(toNotificationDto), nextCursor: page.nextCursor };
  },

  counts(userId: string): Promise<NotificationCountsDto> {
    return notificationRepository.counts(userId);
  },

  async setRead(notificationId: string, userId: string, isRead: boolean): Promise<NotificationDto> {
    const row = await notificationRepository.findById(notificationId);
    if (!row || row.userId.toString() !== userId) {
      throw new ApiError(404, 'Notification not found');
    }
    await notificationRepository.updateById(notificationId, {
      isRead,
      readAt: isRead ? new Date() : null,
    });
    return this.reload(notificationId, userId);
  },

  async markAllRead(userId: string): Promise<number> {
    const modified = await notificationRepository.markAllRead(userId);
    emitToUser(userId, 'notification:update', { reason: 'read-all' });
    return modified;
  },

  async setArchived(
    notificationId: string,
    userId: string,
    isArchived: boolean,
  ): Promise<NotificationDto> {
    const row = await notificationRepository.findById(notificationId);
    if (!row || row.userId.toString() !== userId) {
      throw new ApiError(404, 'Notification not found');
    }
    await notificationRepository.updateById(notificationId, {
      isArchived,
      archivedAt: isArchived ? new Date() : null,
    });
    return this.reload(notificationId, userId);
  },

  async setStarred(
    notificationId: string,
    userId: string,
    isStarred: boolean,
  ): Promise<NotificationDto> {
    const row = await notificationRepository.findById(notificationId);
    if (!row || row.userId.toString() !== userId) {
      throw new ApiError(404, 'Notification not found');
    }
    await notificationRepository.updateById(notificationId, { isStarred });
    return this.reload(notificationId, userId);
  },

  async remove(notificationId: string, userId: string): Promise<void> {
    const row = await notificationRepository.findById(notificationId);
    if (!row || row.userId.toString() !== userId) {
      throw new ApiError(404, 'Notification not found');
    }
    await notificationRepository.deleteById(notificationId);
  },

  async reload(notificationId: string, userId: string): Promise<NotificationDto> {
    const row = await notificationRepository.findByIdWithActor(notificationId);
    if (!row || row.userId.toString() !== userId) {
      throw new ApiError(404, 'Notification not found');
    }
    return toNotificationDto(row);
  },

  /** The Inbox page's tab badges — assigned/mentions come from unread typed notifications, watching from the Phase 5 watcher rows. */
  async inboxSummary(userId: string): Promise<InboxSummaryDto> {
    const [assignedCount, mentionCount, watchingCount, counts] = await Promise.all([
      notificationRepository.countByTypesUnread(userId, ['issue_assigned']),
      mentionRepository.countForUser(userId),
      issueWatcherRepository.countForUser(userId),
      notificationRepository.counts(userId),
    ]);
    return {
      assignedCount,
      mentionCount,
      watchingCount,
      unreadCount: counts.unread,
      archivedCount: counts.archived,
      starredCount: counts.starred,
    };
  },

  async listPreferences(userId: string): Promise<NotificationPreferenceDto[]> {
    const rows = await notificationPreferenceRepository.listForUser(userId);
    return rows.map(toNotificationPreferenceDto);
  },

  async upsertPreference(
    userId: string,
    input: {
      workspaceId?: string | null;
      projectId?: string | null;
      mode?: string;
      channels?: { inApp?: boolean; email?: boolean; push?: boolean };
      digest?: string;
    },
  ): Promise<NotificationPreferenceDto> {
    const update: Record<string, unknown> = {};
    if (input.mode !== undefined) update.mode = input.mode;
    if (input.digest !== undefined) update.digest = input.digest;
    if (input.channels?.inApp !== undefined) update['channels.inApp'] = input.channels.inApp;
    if (input.channels?.email !== undefined) update['channels.email'] = input.channels.email;
    if (input.channels?.push !== undefined) update['channels.push'] = input.channels.push;

    const row = await notificationPreferenceRepository.upsert(
      userId,
      input.workspaceId ?? null,
      input.projectId ?? null,
      update,
    );
    if (!row) {
      throw new ApiError(500, 'Failed to save notification preference');
    }
    return toNotificationPreferenceDto(row);
  },

  /** Deleting a scoped preference reverts that scope to the next-less-specific one — "reset to default" without a special endpoint. */
  async removePreference(preferenceId: string, userId: string): Promise<void> {
    const deleted = await notificationPreferenceRepository.deleteById(preferenceId, userId);
    if (!deleted) {
      throw new ApiError(404, 'Preference not found');
    }
  },
};
