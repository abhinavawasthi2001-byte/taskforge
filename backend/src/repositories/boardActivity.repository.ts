import type { Types } from 'mongoose';

import type { BoardActivityAction } from '@/constants/board.constants';
import { BoardActivityModel, type IBoardActivity } from '@/models/boardActivity.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface BoardActivityActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface BoardActivityWithActor extends Omit<IBoardActivity, 'actorUserId'> {
  actorUserId: BoardActivityActor;
}

const ACTOR_FIELDS = 'firstName lastName avatarUrl';

export const boardActivityRepository = {
  log(data: {
    boardId: Types.ObjectId;
    actorUserId: Types.ObjectId;
    action: BoardActivityAction;
    metadata?: Record<string, unknown>;
  }): Promise<IBoardActivity> {
    return BoardActivityModel.create(data);
  },

  async listForBoard(
    boardId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<BoardActivityWithActor>> {
    const rows = await BoardActivityModel.find({
      boardId,
      ...buildCursorMatch(options.cursor),
    })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ actorUserId: BoardActivityActor }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows as unknown as BoardActivityWithActor[], options.limit);
  },

  async listRecentForBoard(
    boardId: Types.ObjectId | string,
    limit: number,
  ): Promise<BoardActivityWithActor[]> {
    const rows = await BoardActivityModel.find({ boardId })
      .sort({ _id: -1 })
      .limit(limit)
      .populate<{ actorUserId: BoardActivityActor }>('actorUserId', ACTOR_FIELDS)
      .exec();
    return rows as unknown as BoardActivityWithActor[];
  },

  async deleteAllForBoard(boardId: Types.ObjectId | string): Promise<void> {
    await BoardActivityModel.deleteMany({ boardId }).exec();
  },
};
