import { Types } from 'mongoose';

import type { BoardActivityAction } from '@/models/boardActivity.model';
import { boardActivityRepository } from '@/repositories/boardActivity.repository';

export const boardActivityService = {
  async log(
    boardId: Types.ObjectId | string,
    actorId: Types.ObjectId | string | null,
    action: BoardActivityAction,
    metadata: Record<string, unknown> = {},
  ): Promise<void> {
    await boardActivityRepository.create({ boardId, actorId, action, metadata });
  },

  async getActivity(boardId: string, limit = 50, skip = 0) {
    return boardActivityRepository.list(boardId, limit, skip);
  },
};
