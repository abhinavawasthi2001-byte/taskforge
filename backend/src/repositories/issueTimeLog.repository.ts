import { Types, type UpdateQuery } from 'mongoose';

import { IssueTimeLogModel, type IIssueTimeLog } from '@/models/issueTimeLog.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface TimeLogUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface IssueTimeLogWithUser extends Omit<IIssueTimeLog, 'userId'> {
  userId: TimeLogUser;
}

const USER_FIELDS = 'firstName lastName avatarUrl';

export const issueTimeLogRepository = {
  create(data: Partial<IIssueTimeLog>): Promise<IIssueTimeLog> {
    return IssueTimeLogModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueTimeLog | null> {
    return IssueTimeLogModel.findById(id).exec();
  },

  /** The single running timer (if any) a user has on an issue — service enforces there's never more than one. */
  findRunningTimer(
    issueId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
  ): Promise<IIssueTimeLog | null> {
    return IssueTimeLogModel.findOne({ issueId, userId, type: 'timer', stoppedAt: null }).exec();
  },

  async listForIssue(
    issueId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<IssueTimeLogWithUser>> {
    const rows = await IssueTimeLogModel.find({ issueId, ...buildCursorMatch(options.cursor) })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ userId: TimeLogUser }>('userId', USER_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IIssueTimeLog>,
  ): Promise<IIssueTimeLog | null> {
    return IssueTimeLogModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async sumMinutesForIssue(issueId: Types.ObjectId | string): Promise<number> {
    const [row] = await IssueTimeLogModel.aggregate<{ total: number }>([
      { $match: { issueId: new Types.ObjectId(issueId), minutes: { $ne: null } } },
      { $group: { _id: null, total: { $sum: '$minutes' } } },
    ]).exec();
    return row?.total ?? 0;
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueTimeLogModel.deleteMany({ issueId }).exec();
  },
};
