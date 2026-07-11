import { Types } from 'mongoose';

import type { PinnableEntityType } from '@/constants/search.constants';
import { PinnedItemModel, type IPinnedItem } from '@/models/pinnedItem.model';

export const pinnedItemRepository = {
  findOne(
    userId: Types.ObjectId | string,
    entityType: PinnableEntityType,
    entityId: Types.ObjectId | string,
  ): Promise<IPinnedItem | null> {
    return PinnedItemModel.findOne({ userId, entityType, entityId }).exec();
  },

  async create(data: {
    userId: Types.ObjectId;
    entityType: PinnableEntityType;
    entityId: Types.ObjectId;
  }): Promise<IPinnedItem> {
    const order = await PinnedItemModel.countDocuments({ userId: data.userId });
    return PinnedItemModel.create({ ...data, order });
  },

  async deleteById(id: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<boolean> {
    const result = await PinnedItemModel.deleteOne({ _id: id, userId }).exec();
    return result.deletedCount > 0;
  },

  listForUser(userId: Types.ObjectId | string, entityType?: PinnableEntityType): Promise<IPinnedItem[]> {
    const query: Record<string, unknown> = { userId };
    if (entityType) query.entityType = entityType;
    return PinnedItemModel.find(query).sort({ order: 1 }).exec();
  },

  async deleteAllForEntity(
    entityType: PinnableEntityType,
    entityId: Types.ObjectId | string,
  ): Promise<void> {
    await PinnedItemModel.deleteMany({ entityType, entityId }).exec();
  },
};
