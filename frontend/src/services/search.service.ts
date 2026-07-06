import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  SavedSearch,
  RecentSearch,
  Favorite,
  PinnedItem,
  RecentItem,
  Note,
  GlobalSearchResult,
} from '@/types/search.types';
import type { PopulatedIssue } from '@/types/board.types';

export const searchApi = {
  // ── Unified & Advanced Search ────────────────────────────────────────────────

  async globalSearch(workspaceId: string, query: string): Promise<GlobalSearchResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<GlobalSearchResult>>('/search/global', {
      params: { workspaceId, query },
    });
    return data.data!;
  },

  async searchIssues(projectId: string, query: string): Promise<PopulatedIssue[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: PopulatedIssue[] }>>('/search/issues', {
      params: { projectId, query },
    });
    return data.data!.items;
  },

  // ── Saved Search CRUD ────────────────────────────────────────────────────────

  async createSavedSearch(payload: Partial<SavedSearch>): Promise<SavedSearch> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ savedSearch: SavedSearch }>>('/search/saved', payload);
    return data.data!.savedSearch;
  },

  async listSavedSearches(workspaceId: string): Promise<SavedSearch[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SavedSearch[] }>>('/search/saved', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  async updateSavedSearch(id: string, payload: Partial<SavedSearch>): Promise<SavedSearch> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ savedSearch: SavedSearch }>>(`/search/saved/${id}`, payload);
    return data.data!.savedSearch;
  },

  async deleteSavedSearch(id: string): Promise<void> {
    await httpClient.delete(`/search/saved/${id}`);
  },

  async listRecentSearches(workspaceId: string): Promise<RecentSearch[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: RecentSearch[] }>>('/search/recent', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  // ── Favorites Bookmarks ──────────────────────────────────────────────────────

  async listFavorites(workspaceId: string): Promise<Favorite[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Favorite[] }>>('/search/favorites', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  async addFavorite(payload: { workspaceId: string; targetType: string; targetId: string }): Promise<Favorite> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ favorite: Favorite }>>('/search/favorites', payload);
    return data.data!.favorite;
  },

  async removeFavorite(targetId: string, targetType: string): Promise<void> {
    await httpClient.delete(`/search/favorites/${targetId}`, {
      params: { targetType },
    });
  },

  // ── Pinned Items ─────────────────────────────────────────────────────────────

  async listPinned(workspaceId: string): Promise<PinnedItem[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: PinnedItem[] }>>('/search/pinned', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  async pinItem(payload: { workspaceId: string; targetType: string; targetId: string }): Promise<PinnedItem> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ pinned: PinnedItem }>>('/search/pinned', payload);
    return data.data!.pinned;
  },

  async unpinItem(targetId: string, targetType: string): Promise<void> {
    await httpClient.delete(`/search/pinned/${targetId}`, {
      params: { targetType },
    });
  },

  // ── Recent Viewed Items ───────────────────────────────────────────────────────

  async listRecentViews(workspaceId: string): Promise<RecentItem[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: RecentItem[] }>>('/search/recents', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  async logView(payload: { workspaceId: string; targetType: string; targetId: string }): Promise<void> {
    await httpClient.post('/search/recents/log', payload);
  },

  // ── Bulk Actions ──────────────────────────────────────────────────────────────

  async bulkUpdate(payload: { issueIds: string[]; action: string; value: unknown }): Promise<void> {
    await httpClient.post('/search/issues/bulk', payload);
  },

  // ── Markdown Scratchpad Notes ────────────────────────────────────────────────

  async listNotes(workspaceId?: string): Promise<Note[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Note[] }>>('/search/notes', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  async createNote(payload: Partial<Note>): Promise<Note> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ note: Note }>>('/search/notes', payload);
    return data.data!.note;
  },

  async updateNote(id: string, payload: Partial<Note>): Promise<Note> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ note: Note }>>(`/search/notes/${id}`, payload);
    return data.data!.note;
  },

  async deleteNote(id: string): Promise<void> {
    await httpClient.delete(`/search/notes/${id}`);
  },
};
