import { Types } from 'mongoose';

import type { FavoritableEntityType } from '@/constants/search.constants';
import { FavoriteModel, type IFavorite } from '@/models/favorite.model';

export const favoriteRepository = {
  findOne(
    userId: Types.ObjectId | string,
    entityType: FavoritableEntityType,
    entityId: Types.ObjectId | string,
  ): Promise<IFavorite | null> {
    return FavoriteModel.findOne({ userId, entityType, entityId }).exec();
  },

  create(data: {
    userId: Types.ObjectId;
    entityType: FavoritableEntityType;
    entityId: Types.ObjectId;
  }): Promise<IFavorite> {
    return FavoriteModel.create(data);
  },

  async deleteById(id: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<boolean> {
    const result = await FavoriteModel.deleteOne({ _id: id, userId }).exec();
    return result.deletedCount > 0;
  },

  listForUser(userId: Types.ObjectId | string, entityType?: FavoritableEntityType): Promise<IFavorite[]> {
    const query: Record<string, unknown> = { userId };
    if (entityType) query.entityType = entityType;
    return FavoriteModel.find(query).sort({ _id: -1 }).exec();
  },

  async deleteAllForEntity(
    entityType: FavoritableEntityType,
    entityId: Types.ObjectId | string,
  ): Promise<void> {
    await FavoriteModel.deleteMany({ entityType, entityId }).exec();
  },
};
