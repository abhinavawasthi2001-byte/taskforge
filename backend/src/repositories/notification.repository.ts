import { Types } from 'mongoose';

import type { NotificationEntityType, NotificationType } from '@/constants/notification.constants';
import { NotificationModel, type INotification } from '@/models/notification.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';
import type { PopulatedActor, WithActor } from '@/utils/notificationMapper.util';

const ACTOR_FIELDS = 'firstName lastName email avatarUrl';

export interface NotificationListFilters {
  cursor?: string;
  limit: number;
  /** 'unread' | 'read' narrow by read state; archived rows are EXCLUDED unless view === 'archived'. */
  view?: 'all' | 'unread' | 'read' | 'archived' | 'starred';
  type?: NotificationType;
  /** Case-insensitive regex over the frozen title/body display strings. */
  search?: string;
}

export interface CreateNotificationData {
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  actorUserId: Types.ObjectId | null;
  workspaceId: Types.ObjectId | null;
  projectId: Types.ObjectId | null;
  issueId: Types.ObjectId | null;
  entityType: NotificationEntityType | null;
  entityId: Types.ObjectId | null;
}

function escapeRegex(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildViewFilter(view: NotificationListFilters['view']): Record<string, unknown> {
  switch (view) {
    case 'unread':
      return { isRead: false, isArchived: false };
    case 'read':
      return { isRead: true, isArchived: false };
    case 'archived':
      return { isArchived: true };
    case 'starred':
      return { isStarred: true };
    default:
      return { isArchived: false };
  }
}

export const notificationRepository = {
  /** Batch write — one dispatch fans out to N recipients in a single insertMany. */
  async createMany(rows: CreateNotificationData[]): Promise<INotification[]> {
    if (rows.length === 0) return [];
    return NotificationModel.insertMany(rows);
  },

  findById(id: string): Promise<INotification | null> {
    return NotificationModel.findById(id).exec();
  },

  async findByIdWithActor(id: string): Promise<WithActor<INotification, 'actorUserId'> | null> {
    return NotificationModel.findById(id)
      .populate<{ actorUserId: PopulatedActor | null }>('actorUserId', ACTOR_FIELDS)
      .exec();
  },

  async listForUser(
    userId: string,
    filters: NotificationListFilters,
  ): Promise<CursorPaginationResult<WithActor<INotification, 'actorUserId'>>> {
    const query: Record<string, unknown> = {
      userId,
      ...buildViewFilter(filters.view),
      ...buildCursorMatch(filters.cursor),
    };
    if (filters.type) query.type = filters.type;
    if (filters.search) {
      const regex = new RegExp(escapeRegex(filters.search), 'i');
      query.$or = [{ title: regex }, { body: regex }];
    }

    const rows = await NotificationModel.find(query)
      .sort({ _id: -1 })
      .limit(filters.limit + 1)
      .populate<{ actorUserId: PopulatedActor | null }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows, filters.limit);
  },

  countUnread(userId: string): Promise<number> {
    return NotificationModel.countDocuments({ userId, isRead: false, isArchived: false }).exec();
  },

  async counts(userId: string): Promise<{
    unread: number;
    read: number;
    archived: number;
    starred: number;
  }> {
    const [unread, read, archived, starred] = await Promise.all([
      NotificationModel.countDocuments({ userId, isRead: false, isArchived: false }).exec(),
      NotificationModel.countDocuments({ userId, isRead: true, isArchived: false }).exec(),
      NotificationModel.countDocuments({ userId, isArchived: true }).exec(),
      NotificationModel.countDocuments({ userId, isStarred: true }).exec(),
    ]);
    return { unread, read, archived, starred };
  },

  countByTypesUnread(userId: string, types: NotificationType[]): Promise<number> {
    return NotificationModel.countDocuments({
      userId,
      type: { $in: types },
      isRead: false,
      isArchived: false,
    }).exec();
  },

  async updateById(id: string, update: Record<string, unknown>): Promise<void> {
    await NotificationModel.updateOne({ _id: id }, { $set: update }).exec();
  },

  async markAllRead(userId: string): Promise<number> {
    const result = await NotificationModel.updateMany(
      { userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } },
    ).exec();
    return result.modifiedCount;
  },

  async deleteById(id: string): Promise<void> {
    await NotificationModel.deleteOne({ _id: id }).exec();
  },

  /** Digest source: unread, unarchived notifications created since the last digest window. */
  listUnreadSince(userId: Types.ObjectId, since: Date | null): Promise<INotification[]> {
    const query: Record<string, unknown> = { userId, isRead: false, isArchived: false };
    if (since) query.createdAt = { $gt: since };
    return NotificationModel.find(query).sort({ _id: -1 }).limit(50).exec();
  },
};
