import { Types } from 'mongoose';

import {
  BoardIssuePositionModel,
  type IBoardIssuePosition,
} from '@/models/boardIssuePosition.model';

/** Minimum gap between float order values before a full reindex is needed */
const REINDEX_THRESHOLD = 0.001;
/** Reindex step: positions reset to multiples of this */
const REINDEX_STEP = 1000;

export const boardIssuePositionRepository = {
  /**
   * Upsert an issue's position on a board. Used when adding an issue to a board
   * for the first time, or when moving it between columns.
   */
  upsert(data: {
    boardId: Types.ObjectId | string;
    columnId: Types.ObjectId | string;
    issueId: Types.ObjectId | string;
    order: number;
  }): Promise<IBoardIssuePosition> {
    return BoardIssuePositionModel.findOneAndUpdate(
      { boardId: data.boardId, issueId: data.issueId },
      {
        $set: {
          columnId: data.columnId,
          order: data.order,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec() as Promise<IBoardIssuePosition>;
  },

  findByBoardAndIssue(
    boardId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<IBoardIssuePosition | null> {
    return BoardIssuePositionModel.findOne({ boardId, issueId }).exec();
  },

  /** Returns all positions for a column, sorted by order ascending. */
  findByColumn(
    boardId: Types.ObjectId | string,
    columnId: Types.ObjectId | string,
  ): Promise<IBoardIssuePosition[]> {
    return BoardIssuePositionModel.find({ boardId, columnId }).sort({ order: 1 }).exec();
  },

  /** Returns all positions for a board — used for duplicate/clone operations. */
  findByBoard(boardId: Types.ObjectId | string): Promise<IBoardIssuePosition[]> {
    return BoardIssuePositionModel.find({ boardId }).exec();
  },

  async deleteByBoardAndIssue(
    boardId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<void> {
    await BoardIssuePositionModel.deleteOne({ boardId, issueId }).exec();
  },

  async deleteByColumn(columnId: Types.ObjectId | string): Promise<void> {
    await BoardIssuePositionModel.deleteMany({ columnId }).exec();
  },

  async deleteByBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardIssuePositionModel.deleteMany({ boardId }).exec();
  },

  /**
   * Compute the insertion order value for a new issue at `targetIndex` within
   * a sorted list of existing positions. Uses fractional midpoint strategy.
   * Triggers a full reindex if the gap would collapse below REINDEX_THRESHOLD.
   */
  async computeInsertOrder(
    boardId: Types.ObjectId | string,
    columnId: Types.ObjectId | string,
    targetIndex: number,
  ): Promise<number> {
    const positions = await this.findByColumn(boardId, columnId);

    if (positions.length === 0) return REINDEX_STEP;

    const clampedIndex = Math.max(0, Math.min(targetIndex, positions.length));

    const before = clampedIndex > 0 ? positions[clampedIndex - 1].order : 0;
    const after =
      clampedIndex < positions.length ? positions[clampedIndex].order : before + 2 * REINDEX_STEP;

    const mid = (before + after) / 2;

    if (after - before < REINDEX_THRESHOLD) {
      // Trigger full reindex for this column
      await this.reindexColumn(boardId, columnId);
      const refreshed = await this.findByColumn(boardId, columnId);
      const b2 = clampedIndex > 0 ? refreshed[clampedIndex - 1].order : 0;
      const a2 =
        clampedIndex < refreshed.length
          ? refreshed[clampedIndex].order
          : b2 + 2 * REINDEX_STEP;
      return (b2 + a2) / 2;
    }

    return mid;
  },

  /** Resets order values to multiples of REINDEX_STEP for a column. */
  async reindexColumn(
    boardId: Types.ObjectId | string,
    columnId: Types.ObjectId | string,
  ): Promise<void> {
    const positions = await this.findByColumn(boardId, columnId);
    await Promise.all(
      positions.map((pos, idx) =>
        BoardIssuePositionModel.updateOne(
          { _id: pos._id },
          { $set: { order: (idx + 1) * REINDEX_STEP } },
        ).exec(),
      ),
    );
  },

  /**
   * Bulk update orders for multiple positions within one column.
   * Receives an array of { issueId, order } pairs.
   */
  async bulkUpdateOrder(
    boardId: Types.ObjectId | string,
    updates: Array<{ issueId: string; order: number }>,
  ): Promise<void> {
    await Promise.all(
      updates.map(({ issueId, order }) =>
        BoardIssuePositionModel.updateOne({ boardId, issueId }, { $set: { order } }).exec(),
      ),
    );
  },
};
