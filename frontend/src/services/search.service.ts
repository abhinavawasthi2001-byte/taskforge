import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  AdvancedIssueSearchResult,
  CommandHistoryEntry,
  GlobalSearchResult,
  RecentItemEntry,
  RecentItemEntityType,
  RecentSearch,
  SavedSearch,
  SavedSearchVisibility,
  SearchableEntityType,
} from '@/types/search.types';

export interface SearchParams {
  q: string;
  entityTypes?: SearchableEntityType[];
  workspaceId?: string;
  limit?: number;
}

export interface SearchIssuesParams {
  q: string;
  workspaceId: string;
  projectId?: string;
  cursor?: string;
  limit?: number;
}

export interface CreateSavedSearchValues {
  workspaceId: string;
  name: string;
  projectId?: string | null;
  queryString: string;
  visibility?: SavedSearchVisibility;
}

export type UpdateSavedSearchValues = Partial<
  Omit<CreateSavedSearchValues, 'workspaceId'> & { order: number }
>;

/** All `/api/search` (+ `/api/favorites`/`/api/pinned` live in their own service files) calls live here. */
export const searchApi = {
  async search(params: SearchParams): Promise<GlobalSearchResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<GlobalSearchResult>>('/search', {
      params: { ...params, entityTypes: params.entityTypes?.join(',') },
    });
    return data.data!;
  },

  async globalSearch(q: string): Promise<GlobalSearchResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<GlobalSearchResult>>('/search/global', {
      params: { q },
    });
    return data.data!;
  },

  async searchIssues(params: SearchIssuesParams): Promise<AdvancedIssueSearchResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<AdvancedIssueSearchResult>>(
      '/search/issues',
      { params },
    );
    return data.data!;
  },

  // ── Saved searches / views ──────────────────────────────────────────────

  async createSavedSearch(values: CreateSavedSearchValues): Promise<SavedSearch> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ savedSearch: SavedSearch }>>(
      '/search/saved',
      values,
    );
    return data.data!.savedSearch;
  },

  async listSavedSearches(workspaceId: string): Promise<{ mine: SavedSearch[]; shared: SavedSearch[] }> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ mine: SavedSearch[]; shared: SavedSearch[] }>>(
      '/search/saved',
      { params: { workspaceId } },
    );
    return data.data!;
  },

  async updateSavedSearch(id: string, values: UpdateSavedSearchValues): Promise<SavedSearch> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ savedSearch: SavedSearch }>>(
      `/search/saved/${id}`,
      values,
    );
    return data.data!.savedSearch;
  },

  async deleteSavedSearch(id: string): Promise<void> {
    await httpClient.delete(`/search/saved/${id}`);
  },

  async duplicateSavedSearch(id: string, name?: string): Promise<SavedSearch> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ savedSearch: SavedSearch }>>(
      `/search/saved/${id}/duplicate`,
      { name },
    );
    return data.data!.savedSearch;
  },

  async executeSavedSearch(
    id: string,
    params: { cursor?: string; limit?: number } = {},
  ): Promise<AdvancedIssueSearchResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<AdvancedIssueSearchResult>>(
      `/search/saved/${id}/execute`,
      { params },
    );
    return data.data!;
  },

  // ── Recent searches ──────────────────────────────────────────────────────

  async listRecentSearches(limit?: number): Promise<RecentSearch[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: RecentSearch[] }>>(
      '/search/recent',
      { params: { limit } },
    );
    return data.data!.items;
  },

  async deleteRecentSearch(id: string): Promise<void> {
    await httpClient.delete(`/search/recent/${id}`);
  },

  async clearRecentSearches(): Promise<void> {
    await httpClient.delete('/search/recent');
  },

  // ── Recent items ("Recently Viewed") ─────────────────────────────────────

  async recordRecentItem(workspaceId: string, entityType: RecentItemEntityType, entityId: string): Promise<void> {
    await httpClient.post('/search/recent-items', { workspaceId, entityType, entityId });
  },

  async listRecentItems(
    workspaceId: string,
    limit?: number,
    entityType?: RecentItemEntityType,
  ): Promise<RecentItemEntry[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: RecentItemEntry[] }>>(
      '/search/recent-items',
      { params: { workspaceId, limit, entityType } },
    );
    return data.data!.items;
  },

  // ── Command history ──────────────────────────────────────────────────────

  async recordCommand(workspaceId: string, commandId: string, label: string): Promise<void> {
    await httpClient.post('/search/commands', { workspaceId, commandId, label });
  },

  async listRecentCommands(limit?: number): Promise<CommandHistoryEntry[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: CommandHistoryEntry[] }>>(
      '/search/commands',
      { params: { limit } },
    );
    return data.data!.items;
  },
};
