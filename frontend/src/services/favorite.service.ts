import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { FavoritableEntityType, FavoriteEntry } from '@/types/search.types';

/** All `/api/favorites` calls — covers Issue/Sprint/SavedSearch only; Board/Project keep their own dedicated favorite endpoints (`boardApi.toggleFavorite`, `projectApi`'s member-scoped favorite). See `docs/phase-8-search-productivity.md`. */
export const favoriteApi = {
  async list(entityType?: FavoritableEntityType): Promise<FavoriteEntry[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: FavoriteEntry[] }>>('/favorites', {
      params: { entityType },
    });
    return data.data!.items;
  },

  async add(entityType: FavoritableEntityType, entityId: string): Promise<FavoriteEntry> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ favorite: FavoriteEntry }>>('/favorites', {
      entityType,
      entityId,
    });
    return data.data!.favorite;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/favorites/${id}`);
  },
};
