import { Types } from 'mongoose';

import { IssueWatcherModel, type IIssueWatcher } from '@/models/issueWatcher.model';

export interface IssueWatcherUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

export interface IssueWatcherWithUser extends Omit<IIssueWatcher, 'userId'> {
  userId: IssueWatcherUser;
}

export const issueWatcherRepository = {
  find(
    issueId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
  ): Promise<IIssueWatcher | null> {
    return IssueWatcherModel.findOne({ issueId, userId }).exec();
  },

  create(issueId: Types.ObjectId, userId: Types.ObjectId): Promise<IIssueWatcher> {
    return IssueWatcherModel.create({ issueId, userId });
  },

  listForIssue(issueId: Types.ObjectId | string): Promise<IssueWatcherWithUser[]> {
    return IssueWatcherModel.find({ issueId })
      .populate<{ userId: IssueWatcherUser }>('userId', 'firstName lastName email avatarUrl')
      .sort({ _id: 1 })
      .exec() as unknown as Promise<IssueWatcherWithUser[]>;
  },

  listUserIdsForIssue(issueId: Types.ObjectId | string): Promise<IIssueWatcher[]> {
    return IssueWatcherModel.find({ issueId }).exec();
  },

  countForIssue(issueId: Types.ObjectId | string): Promise<number> {
    return IssueWatcherModel.countDocuments({ issueId }).exec();
  },

  /** Phase 9 (additive): the Inbox "Watching" tab badge — how many issues this user watches. */
  countForUser(userId: Types.ObjectId | string): Promise<number> {
    return IssueWatcherModel.countDocuments({ userId }).exec();
  },

  /** Phase 9 (additive): the Inbox "Watching" tab list — this user's watch rows, newest first. */
  listForUser(userId: Types.ObjectId | string, limit: number): Promise<IIssueWatcher[]> {
    return IssueWatcherModel.find({ userId }).sort({ _id: -1 }).limit(limit).exec();
  },

  async remove(issueId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<void> {
    await IssueWatcherModel.deleteOne({ issueId, userId }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueWatcherModel.deleteMany({ issueId }).exec();
  },
};
