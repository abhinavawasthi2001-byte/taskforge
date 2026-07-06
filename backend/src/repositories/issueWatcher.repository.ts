import { Types } from 'mongoose';

import { IssueWatcherModel, type IIssueWatcher } from '@/models/issueWatcher.model';

export const issueWatcherRepository = {
  async addWatcher(issueId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<IIssueWatcher> {
    const q = { issueId: new Types.ObjectId(issueId), userId: new Types.ObjectId(userId) };
    return IssueWatcherModel.findOneAndUpdate(q, q, { upsert: true, new: true }).exec() as Promise<IIssueWatcher>;
  },

  async removeWatcher(issueId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<void> {
    await IssueWatcherModel.deleteOne({
      issueId: new Types.ObjectId(issueId),
      userId: new Types.ObjectId(userId),
    }).exec();
  },

  async isWatching(issueId: Types.ObjectId | string, userId: Types.ObjectId | string): Promise<boolean> {
    const count = await IssueWatcherModel.countDocuments({
      issueId: new Types.ObjectId(issueId),
      userId: new Types.ObjectId(userId),
    }).exec();
    return count > 0;
  },

  async listWatchers(issueId: Types.ObjectId | string): Promise<IIssueWatcher[]> {
    return IssueWatcherModel.find({ issueId: new Types.ObjectId(issueId) })
      .populate('userId', 'firstName lastName username email avatarUrl')
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueWatcherModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
