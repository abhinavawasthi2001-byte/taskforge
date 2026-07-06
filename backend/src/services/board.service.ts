import { Types } from 'mongoose';

import type { IBoard, BoardType, BoardVisibility } from '@/models/board.model';
import type { IBoardColumn } from '@/models/boardColumn.model';
import { ProjectStatusModel } from '@/models/projectStatus.model';
import { IssueModel } from '@/models/issue.model';
import { boardRepository } from '@/repositories/board.repository';
import { boardColumnRepository } from '@/repositories/boardColumn.repository';
import { boardIssuePositionRepository } from '@/repositories/boardIssuePosition.repository';
import { boardFilterRepository } from '@/repositories/boardFilter.repository';
import { boardActivityRepository } from '@/repositories/boardActivity.repository';
import { ApiError } from '@/utils/ApiError.util';

export interface CreateBoardData {
  projectId: string;
  workspaceId: string;
  name: string;
  description?: string;
  boardType?: BoardType;
  icon?: string | null;
  color?: string;
  visibility?: BoardVisibility;
  ownerId: string;
}

export interface UpdateBoardData extends Record<string, unknown> {
  name?: string;
  description?: string;
  icon?: string | null;
  color?: string;
  visibility?: BoardVisibility;
}

export interface BoardDashboardStats {
  totalIssues: number;
  activeIssues: number;
  completedIssues: number;
  blockedIssues: number;
  columnsCount: number;
}

export const boardService = {
  /**
   * Creates a board and seeds its columns from the project's existing statuses.
   * Each status becomes one column, preserving the status `order` for column ordering.
   */
  async createBoard(data: CreateBoardData, actorId: string): Promise<IBoard> {
    const board = await boardRepository.create({
      projectId: new Types.ObjectId(data.projectId),
      workspaceId: new Types.ObjectId(data.workspaceId),
      name: data.name,
      description: data.description ?? '',
      boardType: data.boardType ?? 'kanban',
      icon: data.icon ?? null,
      color: data.color ?? '#6366f1',
      visibility: data.visibility ?? 'public',
      ownerId: new Types.ObjectId(data.ownerId),
    });

    // Seed columns from project statuses
    const statuses = await ProjectStatusModel.find({ projectId: data.projectId })
      .sort({ order: 1 })
      .exec();

    const doneCategories = ['done'];

    await Promise.all(
      statuses.map((status, idx) =>
        boardColumnRepository.create({
          boardId: board._id,
          projectId: new Types.ObjectId(data.projectId),
          statusId: status._id,
          name: status.name,
          color: status.color,
          order: (idx + 1) * 1000,
          isDoneColumn: doneCategories.includes(status.category),
        }),
      ),
    );

    await boardActivityRepository.create({
      boardId: board._id,
      actorId,
      action: 'board_created',
      metadata: { name: board.name, boardType: board.boardType },
    });

    return board;
  },

  async getBoard(boardId: string): Promise<IBoard> {
    const board = await boardRepository.findById(boardId);
    if (!board) throw new ApiError(404, 'Board not found');
    return board;
  },

  async updateBoard(boardId: string, data: UpdateBoardData, actorId: string): Promise<IBoard> {
    const board = await boardRepository.findById(boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    const updated = await boardRepository.updateById(boardId, { $set: data });
    if (!updated) throw new ApiError(404, 'Board not found');

    await boardActivityRepository.create({
      boardId,
      actorId,
      action: 'board_updated',
      metadata: data,
    });

    return updated;
  },

  async archiveBoard(boardId: string, actorId: string): Promise<IBoard> {
    const board = await boardRepository.findById(boardId);
    if (!board) throw new ApiError(404, 'Board not found');
    if (board.isArchived) throw new ApiError(400, 'Board is already archived');

    const updated = await boardRepository.updateById(boardId, {
      $set: { isArchived: true, archivedAt: new Date() },
    });

    await boardActivityRepository.create({
      boardId,
      actorId,
      action: 'board_archived',
      metadata: { name: board.name },
    });

    return updated!;
  },

  async restoreBoard(boardId: string, actorId: string): Promise<IBoard> {
    const board = await boardRepository.findById(boardId);
    if (!board) throw new ApiError(404, 'Board not found');
    if (!board.isArchived) throw new ApiError(400, 'Board is not archived');

    const updated = await boardRepository.updateById(boardId, {
      $set: { isArchived: false, archivedAt: null },
    });

    await boardActivityRepository.create({
      boardId,
      actorId,
      action: 'board_restored',
      metadata: { name: board.name },
    });

    return updated!;
  },

  async deleteBoard(boardId: string, actorId: string): Promise<void> {
    const board = await boardRepository.findById(boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    // Cascade delete positions, filters, activity
    await boardIssuePositionRepository.deleteByBoard(boardId);
    await boardFilterRepository.deleteByBoard(boardId);
    await boardActivityRepository.deleteByBoard(boardId);

    // Delete columns
    const columns = await boardColumnRepository.findAllByBoardId(boardId);
    await Promise.all(columns.map((col) => boardColumnRepository.deleteById(col._id)));

    await boardRepository.deleteById(boardId);

    await boardActivityRepository.create({
      boardId,
      actorId,
      action: 'board_deleted',
      metadata: { name: board.name },
    });
  },

  /**
   * Duplicates a board: copies board metadata, columns, and issue positions.
   * Does NOT copy activity logs — the new board starts fresh.
   */
  async duplicateBoard(
    boardId: string,
    newName: string,
    actorId: string,
  ): Promise<IBoard> {
    const source = await boardRepository.findById(boardId);
    if (!source) throw new ApiError(404, 'Board not found');

    const newBoard = await boardRepository.create({
      projectId: source.projectId,
      workspaceId: source.workspaceId,
      name: newName,
      description: source.description,
      boardType: source.boardType,
      icon: source.icon ?? undefined,
      color: source.color,
      visibility: source.visibility,
      ownerId: new Types.ObjectId(actorId),
    });

    // Clone columns
    const sourceColumns = await boardColumnRepository.findAllByBoardId(boardId);
    const columnIdMap = new Map<string, Types.ObjectId>(); // oldId → newId

    await Promise.all(
      sourceColumns.map(async (col) => {
        const newCol = await boardColumnRepository.create({
          boardId: newBoard._id,
          projectId: col.projectId,
          statusId: col.statusId,
          name: col.name,
          color: col.color,
          icon: col.icon ?? undefined,
          order: col.order,
          wipLimit: col.wipLimit,
          isDoneColumn: col.isDoneColumn,
        } as Partial<IBoardColumn>);
        columnIdMap.set(col._id.toString(), newCol._id);
      }),
    );

    // Clone issue positions
    const positions = await boardIssuePositionRepository.findByBoard(boardId);
    await Promise.all(
      positions.map((pos) => {
        const newColumnId = columnIdMap.get(pos.columnId.toString());
        if (!newColumnId) return Promise.resolve();
        return boardIssuePositionRepository.upsert({
          boardId: newBoard._id,
          columnId: newColumnId,
          issueId: pos.issueId,
          order: pos.order,
        });
      }),
    );

    await boardActivityRepository.create({
      boardId: newBoard._id,
      actorId,
      action: 'board_duplicated',
      metadata: { sourceBoardId: boardId, name: newBoard.name },
    });

    return newBoard;
  },

  /**
   * Returns board statistics aggregated from BoardIssuePosition + Issue data.
   */
  async getBoardDashboard(
    boardId: string,
    _projectId: string,
  ): Promise<BoardDashboardStats> {
    const positions = await boardIssuePositionRepository.findByBoard(boardId);
    const issueIds = positions.map((p) => p.issueId);

    const [totalIssues, completedIssues, blockedIssues, columnsCount] = await Promise.all([
      IssueModel.countDocuments({ _id: { $in: issueIds }, isArchived: false }).exec(),
      IssueModel.countDocuments({
        _id: { $in: issueIds },
        isArchived: false,
      })
        .populate({ path: 'statusId', match: { category: 'done' } })
        .exec()
        .then(() =>
          // Re-query with join logic via aggregate for accuracy
          IssueModel.aggregate([
            { $match: { _id: { $in: issueIds }, isArchived: false } },
            {
              $lookup: {
                from: 'projectstatuses',
                localField: 'statusId',
                foreignField: '_id',
                as: 'status',
              },
            },
            { $unwind: '$status' },
            { $match: { 'status.category': 'done' } },
            { $count: 'total' },
          ]).then((r) => (r[0]?.total ?? 0)),
        ),
      IssueModel.aggregate([
        { $match: { _id: { $in: issueIds }, isArchived: false } },
        {
          $lookup: {
            from: 'projectstatuses',
            localField: 'statusId',
            foreignField: '_id',
            as: 'status',
          },
        },
        { $unwind: '$status' },
        { $match: { 'status.category': 'blocked' } },
        { $count: 'total' },
      ]).then((r) => r[0]?.total ?? 0),
      boardColumnRepository.countByBoard(boardId),
    ]);

    const activeIssues = totalIssues - completedIssues - blockedIssues;

    return {
      totalIssues,
      activeIssues: Math.max(0, activeIssues),
      completedIssues,
      blockedIssues,
      columnsCount,
    };
  },
};
