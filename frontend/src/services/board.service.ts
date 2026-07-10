import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  Board,
  BoardActivity,
  BoardCard,
  BoardColumn,
  BoardData,
  BoardFilter,
  BoardFilterCriteria,
  BoardListItem,
  BoardStatistics,
  BoardType,
  BoardVisibility,
  CursorPage,
} from '@/types/board.types';

export interface ListBoardsParams {
  projectId: string;
  cursor?: string;
  limit?: number;
  /** Exclusive toggle for the Boards List page's Active/Archived tabs — distinct from Issues' additive `includeArchived`. */
  archivedOnly?: boolean;
}

export interface CreateBoardValues {
  projectId: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  type?: BoardType;
  visibility?: BoardVisibility;
}

export type UpdateBoardValues = Partial<
  Pick<CreateBoardValues, 'name' | 'description' | 'icon' | 'color' | 'type' | 'visibility'>
>;

export interface CreateColumnValues {
  name: string;
  color?: string;
  icon?: string;
  wipLimit?: number | null;
  statusIds: string[];
  isDoneColumn?: boolean;
}

export type UpdateColumnValues = Partial<CreateColumnValues> & { isArchived?: boolean };

/**
 * One request shape handles single-card and multi-select drags alike —
 * `issueIds` is always an array. `toColumnId: null` moves into the
 * Backlog. See `docs/phase-6-boards.md`.
 */
export interface MoveIssuesValues {
  issueIds: string[];
  toColumnId: string | null;
  beforeIssueId?: string | null;
}

interface PageParams {
  cursor?: string;
  limit?: number;
}

/** All `/api/boards` calls live here — components/hooks never touch axios directly. */
export const boardApi = {
  async list(params: ListBoardsParams): Promise<CursorPage<BoardListItem>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<BoardListItem>>>('/boards', {
      params,
    });
    return data.data!;
  },

  async create(values: CreateBoardValues): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>('/boards', values);
    return data.data!.board;
  },

  /** Returns the full Kanban data (columns hydrated with cards) — the Board page needs exactly one request. */
  async getById(id: string): Promise<BoardData> {
    const { data } = await httpClient.get<ApiSuccessResponse<BoardData>>(`/boards/${id}`);
    return data.data!;
  },

  async update(id: string, values: UpdateBoardValues): Promise<Board> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${id}`,
      values,
    );
    return data.data!.board;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/boards/${id}`);
  },

  async archive(id: string): Promise<void> {
    await httpClient.post(`/boards/${id}/archive`);
  },

  async restore(id: string): Promise<void> {
    await httpClient.post(`/boards/${id}/restore`);
  },

  async duplicate(id: string, name?: string): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${id}/duplicate`,
      { name },
    );
    return data.data!.board;
  },

  async toggleFavorite(id: string): Promise<{ isFavorite: boolean }> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ isFavorite: boolean }>>(
      `/boards/${id}/favorite`,
    );
    return data.data!;
  },

  async togglePin(id: string): Promise<{ isPinned: boolean }> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ isPinned: boolean }>>(
      `/boards/${id}/pin`,
    );
    return data.data!;
  },

  async getDashboard(id: string): Promise<BoardStatistics> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ stats: BoardStatistics }>>(
      `/boards/${id}/dashboard`,
    );
    return data.data!.stats;
  },

  // ── Columns ──────────────────────────────────────────────────────────────

  async createColumn(boardId: string, values: CreateColumnValues): Promise<BoardColumn> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ column: BoardColumn }>>(
      `/boards/${boardId}/columns`,
      values,
    );
    return data.data!.column;
  },

  async updateColumn(columnId: string, values: UpdateColumnValues): Promise<BoardColumn> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ column: BoardColumn }>>(
      `/boards/columns/${columnId}`,
      values,
    );
    return data.data!.column;
  },

  async deleteColumn(columnId: string): Promise<void> {
    await httpClient.delete(`/boards/columns/${columnId}`);
  },

  async reorderColumns(boardId: string, columnIds: string[]): Promise<void> {
    await httpClient.patch(`/boards/${boardId}/reorder-columns`, { columnIds });
  },

  // ── Drag & drop ──────────────────────────────────────────────────────────

  async moveIssue(boardId: string, values: MoveIssuesValues): Promise<void> {
    await httpClient.patch(`/boards/${boardId}/move-issue`, values);
  },

  async reorderIssues(boardId: string, values: MoveIssuesValues): Promise<void> {
    await httpClient.patch(`/boards/${boardId}/reorder-issues`, values);
  },

  // ── Backlog ──────────────────────────────────────────────────────────────

  async getBacklog(
    boardId: string,
    params: PageParams & { search?: string } = {},
  ): Promise<CursorPage<BoardCard>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<BoardCard>>>(
      `/boards/${boardId}/backlog`,
      { params },
    );
    return data.data!;
  },

  async moveBacklogIssue(boardId: string, values: MoveIssuesValues): Promise<void> {
    await httpClient.post(`/boards/${boardId}/backlog/move`, values);
  },

  // ── Saved filters ────────────────────────────────────────────────────────

  async listFilters(boardId: string): Promise<BoardFilter[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: BoardFilter[] }>>(
      `/boards/${boardId}/filters`,
    );
    return data.data!.items;
  },

  async createFilter(
    boardId: string,
    values: { name: string; criteria: BoardFilterCriteria; isShared?: boolean },
  ): Promise<BoardFilter> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ filter: BoardFilter }>>(
      `/boards/${boardId}/filters`,
      values,
    );
    return data.data!.filter;
  },

  async updateFilter(
    filterId: string,
    values: Partial<{ name: string; criteria: BoardFilterCriteria; isShared: boolean }>,
  ): Promise<BoardFilter> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ filter: BoardFilter }>>(
      `/boards/filters/${filterId}`,
      values,
    );
    return data.data!.filter;
  },

  async deleteFilter(filterId: string): Promise<void> {
    await httpClient.delete(`/boards/filters/${filterId}`);
  },

  // ── Activity ─────────────────────────────────────────────────────────────

  async listActivity(boardId: string, params: PageParams = {}): Promise<CursorPage<BoardActivity>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<BoardActivity>>>(
      `/boards/${boardId}/activity`,
      { params },
    );
    return data.data!;
  },
};
