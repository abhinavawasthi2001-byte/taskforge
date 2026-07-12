import type { Types } from 'mongoose';

import { MentionModel, type IMention } from '@/models/mention.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';
import type { PopulatedActor, WithActor } from '@/utils/notificationMapper.util';

const ACTOR_FIELDS = 'firstName lastName avatarUrl';

export const mentionRepository = {
  async createMany(
    rows: {
      mentionedUserId: Types.ObjectId;
      actorUserId: Types.ObjectId;
      workspaceId: Types.ObjectId;
      projectId: Types.ObjectId;
      issueId: Types.ObjectId;
      commentId: Types.ObjectId | null;
      snippet: string;
    }[],
  ): Promise<IMention[]> {
    if (rows.length === 0) return [];
    return MentionModel.insertMany(rows);
  },

  async listForUser(
    userId: string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<WithActor<IMention, 'actorUserId'>>> {
    const rows = await MentionModel.find({
      mentionedUserId: userId,
      ...buildCursorMatch(options.cursor),
    })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ actorUserId: PopulatedActor | null }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  countForUser(userId: string): Promise<number> {
    return MentionModel.countDocuments({ mentionedUserId: userId }).exec();
  },
};
