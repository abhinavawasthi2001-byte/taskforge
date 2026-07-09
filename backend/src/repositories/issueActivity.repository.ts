import type { Types } from 'mongoose';

import { IssueActivityModel, type IIssueActivity } from '@/models/issueActivity.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface IssueActivityActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface IssueActivityWithActor extends Omit<IIssueActivity, 'actorUserId'> {
  actorUserId: IssueActivityActor;
}

const ACTOR_FIELDS = 'firstName lastName avatarUrl';

export const issueActivityRepository = {
  log(data: {
    issueId: Types.ObjectId;
    actorUserId: Types.ObjectId;
    action: string;
    metadata?: Record<string, unknown>;
  }): Promise<IIssueActivity> {
    return IssueActivityModel.create(data);
  },

  async listForIssue(
    issueId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<IssueActivityWithActor>> {
    const rows = await IssueActivityModel.find({ issueId, ...buildCursorMatch(options.cursor) })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ actorUserId: IssueActivityActor }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueActivityModel.deleteMany({ issueId }).exec();
  },
};
