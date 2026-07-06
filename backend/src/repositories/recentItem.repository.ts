import { Types } from 'mongoose';

import { RecentItemModel, type IRecentItem } from '@/models/recentItem.model';

export const recentItemRepository = {
  async logView(data: {
    userId: Types.ObjectId | string;
    workspaceId: Types.ObjectId | string;
    targetType: 'project' | 'issue' | 'board' | 'sprint';
    targetId: Types.ObjectId | string;
  }): Promise<IRecentItem> {
    await RecentItemModel.findOneAndUpdate(
      { userId: data.userId, targetType: data.targetType, targetId: data.targetId },
      { $set: { workspaceId: data.workspaceId, viewedAt: new Date() } },
      { upsert: true, new: true },
    ).exec();

    // Maintain max 10 recent items
    const count = await RecentItemModel.countDocuments({
      userId: data.userId,
      workspaceId: data.workspaceId,
    }).exec();
    if (count > 10) {
      const oldest = await RecentItemModel.find({
        userId: data.userId,
        workspaceId: data.workspaceId,
      })
        .sort({ viewedAt: 1 })
        .limit(1)
        .exec();
      if (oldest.length > 0) {
        await RecentItemModel.deleteOne({ _id: oldest[0]._id }).exec();
      }
    }

    return RecentItemModel.findOne({
      userId: data.userId,
      targetType: data.targetType,
      targetId: data.targetId,
    }).exec() as Promise<IRecentItem>;
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<IRecentItem[]> {
    return RecentItemModel.find({ userId, workspaceId }).sort({ viewedAt: -1 }).exec();
  },
};
