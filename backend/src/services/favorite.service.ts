import { Types } from 'mongoose';

import type { FavoritableEntityType } from '@/constants/search.constants';
import type { FavoriteDto } from '@/interfaces/search.interface';
import { favoriteRepository } from '@/repositories/favorite.repository';
import { resolveEntitySummary } from '@/services/entitySummary.service';
import { ApiError } from '@/utils/ApiError.util';
import { toFavoriteDto } from '@/utils/searchMapper.util';

/**
 * Covers Issue/Sprint/SavedSearch only — Board and Project keep their OWN
 * pre-existing favorite mechanism (`Board.favoritedByUserIds`,
 * `ProjectMember.isFavorite`), which this service does not touch. A
 * combined "My Favorites" page reads from both this service AND those two
 * legacy sources and merges the results client-side — see
 * `docs/phase-8-search-productivity.md` and `search.constants.ts`'s doc
 * comment on `FAVORITABLE_ENTITY_TYPES` for the full reasoning.
 */
export const favoriteService = {
  async add(
    userId: string,
    entityType: FavoritableEntityType,
    entityId: string,
  ): Promise<FavoriteDto> {
    const existing = await favoriteRepository.findOne(userId, entityType, entityId);
    const favorite =
      existing ??
      (await favoriteRepository.create({
        userId: new Types.ObjectId(userId),
        entityType,
        entityId: new Types.ObjectId(entityId),
      }));
    const resolved = await resolveEntitySummary(entityType, entityId);
    return toFavoriteDto(favorite, resolved);
  },

  async remove(id: string, userId: string): Promise<void> {
    const removed = await favoriteRepository.deleteById(id, userId);
    if (!removed) throw new ApiError(404, 'Favorite not found');
  },

  async listForUser(userId: string, entityType?: FavoritableEntityType): Promise<FavoriteDto[]> {
    const favorites = await favoriteRepository.listForUser(userId, entityType);
    const resolved = await Promise.all(
      favorites.map((favorite) => resolveEntitySummary(favorite.entityType, favorite.entityId.toString())),
    );
    return favorites.map((favorite, index) => toFavoriteDto(favorite, resolved[index] ?? null));
  },
};
