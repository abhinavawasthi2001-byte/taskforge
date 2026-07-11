import { Types } from 'mongoose';

import type { RecentItemEntityType } from '@/constants/search.constants';
import { RecentItemModel, type IRecentItem } from '@/models/recentItem.model';

export const recentItemRepository = {
  /** Upserts (bumps `viewedAt`) — opening the same issue twice moves it to the top of "Recently Viewed," it doesn't duplicate the row. */
  async record(
    userId: Types.ObjectId,
    workspaceId: Types.ObjectId,
    entityType: RecentItemEntityType,
    entityId: Types.ObjectId,
  ): Promise<void> {
    await RecentItemModel.findOneAndUpdate(
      { userId, entityType, entityId },
      { $set: { workspaceId, viewedAt: new Date() } },
      { upsert: true },
    ).exec();
  },

  listForUser(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
    limit: number,
    entityType?: RecentItemEntityType,
  ): Promise<IRecentItem[]> {
    const query: Record<string, unknown> = { userId, workspaceId };
    if (entityType) query.entityType = entityType;
    return RecentItemModel.find(query).sort({ viewedAt: -1 }).limit(limit).exec();
  },

  async deleteAllForEntity(
    entityType: RecentItemEntityType,
    entityId: Types.ObjectId | string,
  ): Promise<void> {
    await RecentItemModel.deleteMany({ entityType, entityId }).exec();
  },
};
