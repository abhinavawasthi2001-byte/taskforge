import { Types } from 'mongoose';

import { IssueTimeLogModel, type IIssueTimeLog } from '@/models/issueTimeLog.model';

export const issueTimeLogRepository = {
  create(data: Partial<IIssueTimeLog>): Promise<IIssueTimeLog> {
    return IssueTimeLogModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueTimeLog | null> {
    return IssueTimeLogModel.findById(id).exec();
  },

  async listForIssue(issueId: Types.ObjectId | string): Promise<IIssueTimeLog[]> {
    return IssueTimeLogModel.find({ issueId: new Types.ObjectId(issueId) })
      .sort({ loggedAt: -1 })
      .populate('userId', 'firstName lastName username avatarUrl')
      .exec();
  },

  async sumTimeSpentForIssue(issueId: Types.ObjectId | string): Promise<number> {
    const result = await IssueTimeLogModel.aggregate([
      { $match: { issueId: new Types.ObjectId(issueId) } },
      { $group: { _id: null, totalSpent: { $sum: '$timeSpentSeconds' } } },
    ]).exec();

    return result[0]?.totalSpent || 0;
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueTimeLogModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
