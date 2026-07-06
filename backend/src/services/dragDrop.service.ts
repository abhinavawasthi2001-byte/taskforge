import { Types } from 'mongoose';

import { IssueModel } from '@/models/issue.model';
import { boardRepository } from '@/repositories/board.repository';
import { boardColumnRepository } from '@/repositories/boardColumn.repository';
import { boardIssuePositionRepository } from '@/repositories/boardIssuePosition.repository';
import { boardActivityRepository } from '@/repositories/boardActivity.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { ApiError } from '@/utils/ApiError.util';

export interface MoveIssuePayload {
  boardId: string;
  issueId: string;
  targetColumnId: string;
  /** Float order value computed by the client via midpoint algorithm */
  order: number;
}

export interface ReorderIssuesPayload {
  boardId: string;
  columnId: string;
  /** Full ordered list of issue ids in their new order */
  issueIds: string[];
}

export interface BacklogMovePayload {
  boardId: string;
  issueId: string;
  targetColumnId: string;
  order?: number;
}

export const dragDropService = {
  /**
   * Moves an issue to a new column (and optionally a new position).
   * 1. Updates BoardIssuePosition (upsert)
   * 2. Syncs Issue.statusId to match the target column's statusId
   * These two writes are done sequentially — no transaction needed because
   * the optimistic UI already reflects the change and a partial failure just
   * triggers a client-side rollback via TanStack Query's onError.
   */
  async moveIssue(payload: MoveIssuePayload, actorId: string): Promise<void> {
    const board = await boardRepository.findById(payload.boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    const targetColumn = await boardColumnRepository.findById(payload.targetColumnId);
    if (!targetColumn || targetColumn.boardId.toString() !== payload.boardId) {
      throw new ApiError(404, 'Target column not found on this board');
    }

    const issue = await issueRepository.findById(payload.issueId);
    if (!issue) throw new ApiError(404, 'Issue not found');

    const previousColumnPosition = await boardIssuePositionRepository.findByBoardAndIssue(
      payload.boardId,
      payload.issueId,
    );
    const previousColumnId = previousColumnPosition?.columnId?.toString() ?? null;

    // 1. Update position record
    await boardIssuePositionRepository.upsert({
      boardId: payload.boardId,
      columnId: payload.targetColumnId,
      issueId: payload.issueId,
      order: payload.order,
    });

    // 2. Sync Issue.statusId so that list/table views stay consistent
    if (issue.statusId.toString() !== targetColumn.statusId.toString()) {
      await IssueModel.updateOne(
        { _id: payload.issueId },
        { $set: { statusId: targetColumn.statusId } },
      ).exec();
    }

    await boardActivityRepository.create({
      boardId: payload.boardId,
      actorId,
      action: 'issue_moved',
      metadata: {
        issueId: payload.issueId,
        fromColumnId: previousColumnId,
        toColumnId: payload.targetColumnId,
        order: payload.order,
      },
    });
  },

  /**
   * Reorders issues within the same column after a same-column drag.
   * Assigns new float order values based on the submitted issueIds array.
   */
  async reorderIssues(payload: ReorderIssuesPayload, actorId: string): Promise<void> {
    const board = await boardRepository.findById(payload.boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    const column = await boardColumnRepository.findById(payload.columnId);
    if (!column || column.boardId.toString() !== payload.boardId) {
      throw new ApiError(404, 'Column not found on this board');
    }

    // Assign evenly spaced orders starting at 1000, step 1000
    const updates = payload.issueIds.map((issueId, idx) => ({
      issueId,
      order: (idx + 1) * 1000,
    }));

    await boardIssuePositionRepository.bulkUpdateOrder(payload.boardId, updates);

    await boardActivityRepository.create({
      boardId: payload.boardId,
      actorId,
      action: 'issue_reordered',
      metadata: { columnId: payload.columnId, count: payload.issueIds.length },
    });
  },

  /**
   * Returns the full board state — all columns with their ordered issues populated.
   * Used by the Kanban board page on initial load and after mutations.
   */
  async getBoardWithIssues(boardId: string): Promise<{
    columns: Array<{
      id: string;
      name: string;
      color: string;
      order: number;
      wipLimit: number | null;
      isDoneColumn: boolean;
      isCollapsed: boolean;
      statusId: string;
      issues: Array<{
        positionId: string;
        order: number;
        issue: Record<string, unknown>;
      }>;
    }>;
  }> {
    const columns = await boardColumnRepository.findByBoardId(boardId);

    const columnsWithIssues = await Promise.all(
      columns.map(async (col) => {
        const positions = await boardIssuePositionRepository.findByColumn(boardId, col._id);

        const issueIds = positions.map((p) => p.issueId);
        const issues = await IssueModel.find({ _id: { $in: issueIds } })
          .populate('priorityId', 'name color')
          .populate('statusId', 'name color category')
          .populate('assigneeId', 'firstName lastName avatarUrl')
          .populate('labels', 'name color')
          .lean()
          .exec();

        // Re-sort by position order (DB order may not match array)
        const issueMap = new Map(issues.map((i) => [i._id.toString(), i]));
        const orderedIssues = positions
          .reduce<Array<{ positionId: string; order: number; issue: Record<string, unknown> }>>((acc, pos) => {
            const issue = issueMap.get(pos.issueId.toString());
            if (!issue) return acc;
            acc.push({
              positionId: pos._id.toString(),
              order: pos.order,
              issue: issue as unknown as Record<string, unknown>,
            });
            return acc;
          }, []);

        return {
          id: col._id.toString(),
          name: col.name,
          color: col.color,
          order: col.order,
          wipLimit: col.wipLimit,
          isDoneColumn: col.isDoneColumn,
          isCollapsed: col.isCollapsed,
          statusId: col.statusId.toString(),
          issues: orderedIssues,
        };
      }),
    );

    return { columns: columnsWithIssues };
  },

  /**
   * Returns all issues for a project that have no position on this board.
   * These are the "backlog" — issues not yet planned onto the board.
   */
  async getBacklog(
    boardId: string,
    projectId: string,
    filters: {
      search?: string;
      priorityId?: string;
      assigneeId?: string;
      limit?: number;
      skip?: number;
    },
  ): Promise<{ issues: Record<string, unknown>[]; total: number }> {
    const positions = await boardIssuePositionRepository.findByBoard(boardId);
    const boardIssueIds = positions.map((p) => p.issueId);

    const query: Record<string, unknown> = {
      projectId: new Types.ObjectId(projectId),
      isArchived: false,
      _id: { $nin: boardIssueIds },
    };

    if (filters.search) {
      query.$or = [
        { title: new RegExp(filters.search, 'i') },
        { key: new RegExp(filters.search, 'i') },
      ];
    }
    if (filters.priorityId) query.priorityId = new Types.ObjectId(filters.priorityId);
    if (filters.assigneeId) query.assigneeId = new Types.ObjectId(filters.assigneeId);

    const limit = filters.limit ?? 50;
    const skip = filters.skip ?? 0;

    const [issues, total] = await Promise.all([
      IssueModel.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('priorityId', 'name color')
        .populate('statusId', 'name color category')
        .populate('assigneeId', 'firstName lastName avatarUrl')
        .lean()
        .exec(),
      IssueModel.countDocuments(query).exec(),
    ]);

    return { issues: issues as unknown as Record<string, unknown>[], total };
  },

  /**
   * Moves a backlog issue onto the board at the end of a target column.
   */
  async moveBacklogIssueToBoard(payload: BacklogMovePayload, actorId: string): Promise<void> {
    const board = await boardRepository.findById(payload.boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    const targetColumn = await boardColumnRepository.findById(payload.targetColumnId);
    if (!targetColumn || targetColumn.boardId.toString() !== payload.boardId) {
      throw new ApiError(404, 'Target column not found');
    }

    // Compute order: if not provided, append at the end
    let order = payload.order;
    if (order === undefined) {
      const positions = await boardIssuePositionRepository.findByColumn(
        payload.boardId,
        payload.targetColumnId,
      );
      order =
        positions.length > 0
          ? positions[positions.length - 1].order + 1000
          : 1000;
    }

    await boardIssuePositionRepository.upsert({
      boardId: payload.boardId,
      columnId: payload.targetColumnId,
      issueId: payload.issueId,
      order,
    });

    // Sync status
    await IssueModel.updateOne(
      { _id: payload.issueId },
      { $set: { statusId: targetColumn.statusId } },
    ).exec();

    await boardActivityRepository.create({
      boardId: payload.boardId,
      actorId,
      action: 'issue_added_to_board',
      metadata: {
        issueId: payload.issueId,
        columnId: payload.targetColumnId,
        order,
      },
    });
  },
};
