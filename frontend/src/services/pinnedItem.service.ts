import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { PinnableEntityType, PinnedEntry } from '@/types/search.types';

/** All `/api/pinned` calls — same Issue/Sprint/SavedSearch-only scope as `favorite.service.ts`. */
export const pinnedItemApi = {
  async list(entityType?: PinnableEntityType): Promise<PinnedEntry[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: PinnedEntry[] }>>('/pinned', {
      params: { entityType },
    });
    return data.data!.items;
  },

  async add(entityType: PinnableEntityType, entityId: string): Promise<PinnedEntry> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ pinnedItem: PinnedEntry }>>('/pinned', {
      entityType,
      entityId,
    });
    return data.data!.pinnedItem;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/pinned/${id}`);
  },
};
