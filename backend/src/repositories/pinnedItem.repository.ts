import { Types } from 'mongoose';

import { PinnedItemModel, type IPinnedItem } from '@/models/pinnedItem.model';

export const pinnedItemRepository = {
  async pinItem(data: {
    userId: Types.ObjectId | string;
    workspaceId: Types.ObjectId | string;
    targetType: 'project' | 'board' | 'search';
    targetId: Types.ObjectId | string;
  }): Promise<IPinnedItem> {
    return PinnedItemModel.findOneAndUpdate(
      { userId: data.userId, targetType: data.targetType, targetId: data.targetId },
      { $set: { workspaceId: data.workspaceId } },
      { upsert: true, new: true },
    ).exec() as Promise<IPinnedItem>;
  },

  async unpinItem(
    userId: Types.ObjectId | string,
    targetType: string,
    targetId: Types.ObjectId | string,
  ): Promise<void> {
    await PinnedItemModel.deleteOne({ userId, targetType: targetType as any, targetId }).exec();
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<IPinnedItem[]> {
    return PinnedItemModel.find({ userId, workspaceId }).exec();
  },
};
