import { Types } from 'mongoose';

import { RECENT_SEARCH_LIMIT_PER_USER } from '@/constants/search.constants';
import { RecentSearchModel, type IRecentSearch } from '@/models/recentSearch.model';

export const recentSearchRepository = {
  /** Upserts (bumps `searchedAt`) rather than inserting — re-running the same search moves it to the top instead of duplicating it, then trims anything beyond the per-user cap. */
  async record(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
    entityType: string,
    queryString: string,
  ): Promise<void> {
    await RecentSearchModel.findOneAndUpdate(
      { userId, entityType, queryString },
      { $set: { workspaceId, searchedAt: new Date() } },
      { upsert: true },
    ).exec();

    const excessIds = await RecentSearchModel.find({ userId })
      .sort({ searchedAt: -1 })
      .skip(RECENT_SEARCH_LIMIT_PER_USER)
      .select('_id')
      .exec();
    if (excessIds.length > 0) {
      await RecentSearchModel.deleteMany({ _id: { $in: excessIds.map((row) => row._id) } }).exec();
    }
  },

  listForUser(userId: Types.ObjectId | string, limit: number): Promise<IRecentSearch[]> {
    return RecentSearchModel.find({ userId }).sort({ searchedAt: -1 }).limit(limit).exec();
  },

  async deleteById(id: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<void> {
    await RecentSearchModel.deleteOne({ _id: id, userId }).exec();
  },

  async clearForUser(userId: Types.ObjectId | string): Promise<void> {
    await RecentSearchModel.deleteMany({ userId }).exec();
  },
};
