import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  Board,
  BoardColumn,
  BoardActivity,
  BoardFilter,
  BoardStats,
  BoardWithIssues,
  BacklogResult,
  BoardType,
  BoardVisibility,
} from '@/types/board.types';

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface CreateBoardPayload {
  projectId: string;
  workspaceId: string;
  name: string;
  description?: string;
  boardType?: BoardType;
  icon?: string | null;
  color?: string;
  visibility?: BoardVisibility;
}

export interface ListBoardsParams {
  projectId: string;
  isArchived?: boolean;
  boardType?: string;
  cursor?: string;
  limit?: number;
}

export const boardApi = {
  // ── Boards ─────────────────────────────────────────────────────────────────

  async list(params: ListBoardsParams): Promise<CursorPage<Board>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Board>>>('/boards', {
      params,
    });
    return data.data!;
  },

  async create(payload: CreateBoardPayload): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>('/boards', payload);
    return data.data!.board;
  },

  async get(boardId: string): Promise<Board> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ board: Board }>>(`/boards/${boardId}`);
    return data.data!.board;
  },

  async update(
    boardId: string,
    payload: Partial<Pick<Board, 'name' | 'description' | 'icon' | 'color' | 'visibility'>>,
  ): Promise<Board> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${boardId}`,
      payload,
    );
    return data.data!.board;
  },

  async delete(boardId: string): Promise<void> {
    await httpClient.delete(`/boards/${boardId}`);
  },

  async archive(boardId: string): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${boardId}/archive`,
    );
    return data.data!.board;
  },

  async restore(boardId: string): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${boardId}/restore`,
    );
    return data.data!.board;
  },

  async duplicate(boardId: string, name: string): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${boardId}/duplicate`,
      { name },
    );
    return data.data!.board;
  },

  async favorite(boardId: string): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${boardId}/favorite`,
    );
    return data.data!.board;
  },

  async pin(boardId: string): Promise<Board> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ board: Board }>>(
      `/boards/${boardId}/pin`,
    );
    return data.data!.board;
  },

  async getDashboard(boardId: string): Promise<BoardStats> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ stats: BoardStats }>>(
      `/boards/${boardId}/dashboard`,
    );
    return data.data!.stats;
  },

  async getActivity(boardId: string): Promise<BoardActivity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: BoardActivity[] }>>(
      `/boards/${boardId}/activity`,
    );
    return data.data!.items;
  },

  // ── Board Issues (Kanban state) ─────────────────────────────────────────────

  async getBoardWithIssues(boardId: string): Promise<BoardWithIssues> {
    const { data } = await httpClient.get<ApiSuccessResponse<BoardWithIssues>>(
      `/boards/${boardId}/issues`,
    );
    return data.data!;
  },

  // ── Columns ─────────────────────────────────────────────────────────────────

  async listColumns(boardId: string): Promise<BoardColumn[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: BoardColumn[] }>>(
      `/boards/${boardId}/columns`,
    );
    return data.data!.items;
  },

  async createColumn(
    boardId: string,
    payload: {
      statusId: string;
      name: string;
      color?: string;
      wipLimit?: number | null;
      isDoneColumn?: boolean;
    },
  ): Promise<BoardColumn> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ column: BoardColumn }>>(
      `/boards/${boardId}/columns`,
      payload,
    );
    return data.data!.column;
  },

  async updateColumn(
    columnId: string,
    payload: Partial<Pick<BoardColumn, 'name' | 'color' | 'wipLimit' | 'isDoneColumn' | 'isCollapsed'>>,
  ): Promise<BoardColumn> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ column: BoardColumn }>>(
      `/boards/columns/${columnId}`,
      payload,
    );
    return data.data!.column;
  },

  async deleteColumn(columnId: string): Promise<void> {
    await httpClient.delete(`/boards/columns/${columnId}`);
  },

  async archiveColumn(columnId: string): Promise<BoardColumn> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ column: BoardColumn }>>(
      `/boards/columns/${columnId}/archive`
    );
    return data.data!.column;
  },

  async restoreColumn(columnId: string): Promise<BoardColumn> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ column: BoardColumn }>>(
      `/boards/columns/${columnId}/restore`
    );
    return data.data!.column;
  },

  async reorderColumns(
    boardId: string,
    columns: Array<{ id: string; order: number }>,
  ): Promise<BoardColumn[]> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ items: BoardColumn[] }>>(
      `/boards/${boardId}/reorder-columns`,
      { columns },
    );
    return data.data!.items;
  },

  // ── Drag & Drop ─────────────────────────────────────────────────────────────

  async moveIssue(
    boardId: string,
    payload: { issueId: string; targetColumnId: string; order: number },
  ): Promise<void> {
    await httpClient.patch(`/boards/${boardId}/move-issue`, payload);
  },

  async reorderIssues(
    boardId: string,
    payload: { columnId: string; issueIds: string[] },
  ): Promise<void> {
    await httpClient.patch(`/boards/${boardId}/reorder-issues`, payload);
  },

  // ── Backlog ─────────────────────────────────────────────────────────────────

  async getBacklog(
    boardId: string,
    params?: {
      search?: string;
      priorityId?: string;
      assigneeId?: string;
      limit?: number;
      skip?: number;
    },
  ): Promise<BacklogResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<BacklogResult>>(
      `/boards/${boardId}/backlog`,
      { params },
    );
    return data.data!;
  },

  async moveBacklogIssueToBoard(
    boardId: string,
    payload: { issueId: string; targetColumnId: string; order?: number },
  ): Promise<void> {
    await httpClient.post(`/boards/${boardId}/backlog/move`, payload);
  },

  // ── Saved Filters ─────────────────────────────────────────────────────────

  async getFilters(boardId: string): Promise<BoardFilter[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: BoardFilter[] }>>(
      `/boards/${boardId}/filters`,
    );
    return data.data!.items;
  },

  async createFilter(
    boardId: string,
    payload: { name: string; filterData: Record<string, unknown> },
  ): Promise<BoardFilter> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ filter: BoardFilter }>>(
      `/boards/${boardId}/filters`,
      payload,
    );
    return data.data!.filter;
  },

  async deleteFilter(filterId: string): Promise<void> {
    await httpClient.delete(`/boards/filters/${filterId}`);
  },
};
