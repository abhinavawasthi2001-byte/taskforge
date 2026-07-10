import { Types } from 'mongoose';

import { BoardIssuePositionModel, type IBoardIssuePosition } from '@/models/boardIssuePosition.model';

export const boardIssuePositionRepository = {
  findByBoardAndIssue(
    boardId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<IBoardIssuePosition | null> {
    return BoardIssuePositionModel.findOne({ boardId, issueId }).exec();
  },

  /** `columnId: null` fetches the backlog bucket for this board — see the model's doc comment. */
  listForBucket(
    boardId: Types.ObjectId | string,
    columnId: Types.ObjectId | string | null,
  ): Promise<IBoardIssuePosition[]> {
    return BoardIssuePositionModel.find({ boardId, columnId }).sort({ rank: 1 }).exec();
  },

  listForBoard(boardId: Types.ObjectId | string): Promise<IBoardIssuePosition[]> {
    return BoardIssuePositionModel.find({ boardId }).sort({ rank: 1 }).exec();
  },

  /** Issue ids placed in an actual column (not the backlog) — used to compute "everything else in the project is backlog" without needing one row per issue up front. */
  async listIssueIdsInColumns(boardId: Types.ObjectId | string): Promise<Set<string>> {
    const rows = await BoardIssuePositionModel.find({ boardId, columnId: { $ne: null } })
      .select('issueId')
      .exec();
    return new Set(rows.map((row) => row.issueId.toString()));
  },

  countForColumn(boardId: Types.ObjectId | string, columnId: Types.ObjectId | string): Promise<number> {
    return BoardIssuePositionModel.countDocuments({ boardId, columnId }).exec();
  },

  upsert(
    boardId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
    columnId: Types.ObjectId | string | null,
    rank: string,
  ): Promise<IBoardIssuePosition> {
    return BoardIssuePositionModel.findOneAndUpdate(
      { boardId, issueId },
      { $set: { columnId, rank } },
      { new: true, upsert: true },
    ).exec() as Promise<IBoardIssuePosition>;
  },

  async deleteByBoardAndIssue(
    boardId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<void> {
    await BoardIssuePositionModel.deleteOne({ boardId, issueId }).exec();
  },

  async deleteAllForBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardIssuePositionModel.deleteMany({ boardId }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await BoardIssuePositionModel.deleteMany({ issueId }).exec();
  },
};
