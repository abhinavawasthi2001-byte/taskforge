import { Types } from 'mongoose';

import { RecentSearchModel, type IRecentSearch } from '@/models/recentSearch.model';

export const recentSearchRepository = {
  async saveSearchLog(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
    queryText: string,
  ): Promise<IRecentSearch> {
    // Keep max 15 recent searches per user by trimming older ones
    await RecentSearchModel.findOneAndUpdate(
      { userId, workspaceId, queryText },
      { $set: { updatedAt: new Date() } },
      { upsert: true, new: true },
    ).exec();

    const count = await RecentSearchModel.countDocuments({ userId, workspaceId }).exec();
    if (count > 15) {
      const oldest = await RecentSearchModel.find({ userId, workspaceId })
        .sort({ updatedAt: 1 })
        .limit(1)
        .exec();
      if (oldest.length > 0) {
        await RecentSearchModel.deleteOne({ _id: oldest[0]._id }).exec();
      }
    }

    return RecentSearchModel.findOne({ userId, workspaceId, queryText }).exec() as Promise<IRecentSearch>;
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<IRecentSearch[]> {
    return RecentSearchModel.find({ userId, workspaceId })
      .sort({ updatedAt: -1 })
      .limit(10)
      .exec();
  },
};
