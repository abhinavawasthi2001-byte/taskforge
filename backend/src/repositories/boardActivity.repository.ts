import { Types } from 'mongoose';

import {
  BoardActivityModel,
  type IBoardActivity,
  type BoardActivityAction,
} from '@/models/boardActivity.model';

export const boardActivityRepository = {
  create(data: {
    boardId: Types.ObjectId | string;
    actorId: Types.ObjectId | string | null;
    action: BoardActivityAction;
    metadata?: Record<string, unknown>;
  }): Promise<IBoardActivity> {
    return BoardActivityModel.create({
      boardId: data.boardId,
      actorId: data.actorId ?? null,
      action: data.action,
      metadata: data.metadata ?? {},
    });
  },

  /** Returns activities for a board, newest first, with actor populated. */
  list(
    boardId: Types.ObjectId | string,
    limit = 50,
    skip = 0,
  ): Promise<IBoardActivity[]> {
    return BoardActivityModel.find({ boardId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('actorId', 'firstName lastName username avatarUrl')
      .exec();
  },

  async deleteByBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardActivityModel.deleteMany({ boardId }).exec();
  },
};
