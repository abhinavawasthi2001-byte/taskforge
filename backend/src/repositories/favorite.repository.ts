import { Types } from 'mongoose';

import { FavoriteModel, type IFavorite } from '@/models/favorite.model';

export const favoriteRepository = {
  async addFavorite(data: {
    userId: Types.ObjectId | string;
    workspaceId: Types.ObjectId | string;
    targetType: 'issue' | 'project' | 'board' | 'search';
    targetId: Types.ObjectId | string;
  }): Promise<IFavorite> {
    return FavoriteModel.findOneAndUpdate(
      { userId: data.userId, targetType: data.targetType, targetId: data.targetId },
      { $set: { workspaceId: data.workspaceId } },
      { upsert: true, new: true },
    ).exec() as Promise<IFavorite>;
  },

  async removeFavorite(
    userId: Types.ObjectId | string,
    targetType: string,
    targetId: Types.ObjectId | string,
  ): Promise<void> {
    await FavoriteModel.deleteOne({ userId, targetType: targetType as any, targetId }).exec();
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<IFavorite[]> {
    return FavoriteModel.find({ userId, workspaceId }).exec();
  },
};
