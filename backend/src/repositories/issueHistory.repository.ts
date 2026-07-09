import type { Types } from 'mongoose';

import {
  IssueHistoryModel,
  type IIssueHistory,
  type IIssueHistoryChange,
} from '@/models/issueHistory.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface IssueHistoryActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface IssueHistoryWithActor extends Omit<IIssueHistory, 'actorUserId'> {
  actorUserId: IssueHistoryActor;
}

const ACTOR_FIELDS = 'firstName lastName avatarUrl';

export const issueHistoryRepository = {
  log(data: {
    issueId: Types.ObjectId;
    actorUserId: Types.ObjectId;
    changes: IIssueHistoryChange[];
  }): Promise<IIssueHistory | null> {
    if (data.changes.length === 0) {
      return Promise.resolve(null);
    }
    return IssueHistoryModel.create(data);
  },

  async listForIssue(
    issueId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<IssueHistoryWithActor>> {
    const rows = await IssueHistoryModel.find({ issueId, ...buildCursorMatch(options.cursor) })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ actorUserId: IssueHistoryActor }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueHistoryModel.deleteMany({ issueId }).exec();
  },
};
