import { Types } from 'mongoose';

import type { IBoardColumn } from '@/models/boardColumn.model';
import { boardRepository } from '@/repositories/board.repository';
import { boardColumnRepository } from '@/repositories/boardColumn.repository';
import { boardIssuePositionRepository } from '@/repositories/boardIssuePosition.repository';
import { boardActivityRepository } from '@/repositories/boardActivity.repository';
import { ApiError } from '@/utils/ApiError.util';

export interface CreateColumnData {
  boardId: string;
  projectId: string;
  statusId: string;
  name: string;
  color?: string;
  icon?: string | null;
  wipLimit?: number | null;
  isDoneColumn?: boolean;
}

export interface UpdateColumnData {
  name?: string;
  color?: string;
  icon?: string | null;
  wipLimit?: number | null;
  isDoneColumn?: boolean;
  isCollapsed?: boolean;
}

export const boardColumnService = {
  async createColumn(data: CreateColumnData, actorId: string): Promise<IBoardColumn> {
    const board = await boardRepository.findById(data.boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    // Check that this status isn't already a column on this board
    const existing = await boardColumnRepository.findByBoardAndStatus(data.boardId, data.statusId);
    if (existing) throw new ApiError(409, 'A column for this status already exists on this board');

    const maxOrder = await boardColumnRepository.getMaxOrder(data.boardId);

    const column = await boardColumnRepository.create({
      boardId: new Types.ObjectId(data.boardId),
      projectId: new Types.ObjectId(data.projectId),
      statusId: new Types.ObjectId(data.statusId),
      name: data.name,
      color: data.color ?? '#94a3b8',
      icon: data.icon ?? null,
      order: maxOrder + 1000,
      wipLimit: data.wipLimit ?? null,
      isDoneColumn: data.isDoneColumn ?? false,
    } as Partial<IBoardColumn>);

    await boardActivityRepository.create({
      boardId: data.boardId,
      actorId,
      action: 'column_created',
      metadata: { columnId: column._id.toString(), name: column.name },
    });

    return column;
  },

  async updateColumn(
    columnId: string,
    data: UpdateColumnData,
    actorId: string,
  ): Promise<IBoardColumn> {
    const column = await boardColumnRepository.findById(columnId);
    if (!column) throw new ApiError(404, 'Column not found');

    const updated = await boardColumnRepository.updateById(columnId, { $set: data });
    if (!updated) throw new ApiError(404, 'Column not found');

    if (data.wipLimit !== undefined) {
      await boardActivityRepository.create({
        boardId: column.boardId,
        actorId,
        action: 'wip_limit_changed',
        metadata: { columnId, oldLimit: column.wipLimit, newLimit: data.wipLimit },
      });
    } else {
      await boardActivityRepository.create({
        boardId: column.boardId,
        actorId,
        action: 'column_updated',
        metadata: { columnId, changes: data },
      });
    }

    return updated;
  },

  async deleteColumn(columnId: string, actorId: string): Promise<void> {
    const column = await boardColumnRepository.findById(columnId);
    if (!column) throw new ApiError(404, 'Column not found');

    // Remove all issue positions for this column (issues themselves are untouched)
    await boardIssuePositionRepository.deleteByColumn(columnId);
    await boardColumnRepository.deleteById(columnId);

    await boardActivityRepository.create({
      boardId: column.boardId,
      actorId,
      action: 'column_deleted',
      metadata: { columnId, name: column.name },
    });
  },

  async archiveColumn(columnId: string, actorId: string): Promise<IBoardColumn> {
    const column = await boardColumnRepository.findById(columnId);
    if (!column) throw new ApiError(404, 'Column not found');
    if (column.isArchived) throw new ApiError(400, 'Column is already archived');

    const updated = await boardColumnRepository.updateById(columnId, {
      $set: { isArchived: true },
    });

    await boardActivityRepository.create({
      boardId: column.boardId,
      actorId,
      action: 'column_archived',
      metadata: { columnId, name: column.name },
    });

    return updated!;
  },

  async restoreColumn(columnId: string, actorId: string): Promise<IBoardColumn> {
    const column = await boardColumnRepository.findById(columnId);
    if (!column) throw new ApiError(404, 'Column not found');
    if (!column.isArchived) throw new ApiError(400, 'Column is not archived');

    const updated = await boardColumnRepository.updateById(columnId, {
      $set: { isArchived: false },
    });

    await boardActivityRepository.create({
      boardId: column.boardId,
      actorId,
      action: 'column_restored',
      metadata: { columnId, name: column.name },
    });

    return updated!;
  },

  /**
   * Reorder columns. Receives a full ordered list of { id, order } pairs.
   * Validates that all column ids belong to this board before committing.
   */
  async reorderColumns(
    boardId: string,
    updates: Array<{ id: string; order: number }>,
    actorId: string,
  ): Promise<IBoardColumn[]> {
    const columns = await boardColumnRepository.findAllByBoardId(boardId);
    const columnIds = new Set(columns.map((c) => c._id.toString()));

    for (const u of updates) {
      if (!columnIds.has(u.id)) {
        throw new ApiError(400, `Column ${u.id} does not belong to this board`);
      }
    }

    await boardColumnRepository.bulkUpdateOrder(updates);

    await boardActivityRepository.create({
      boardId,
      actorId,
      action: 'column_reordered',
      metadata: { columnCount: updates.length },
    });

    return boardColumnRepository.findByBoardId(boardId);
  },
};
