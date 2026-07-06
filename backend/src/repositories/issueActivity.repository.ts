import { Types } from 'mongoose';

import { IssueActivityModel, type IIssueActivity } from '@/models/issueActivity.model';

export const issueActivityRepository = {
  create(data: Partial<IIssueActivity>): Promise<IIssueActivity> {
    return IssueActivityModel.create(data);
  },

  async listForIssue(issueId: Types.ObjectId | string, limit = 50): Promise<IIssueActivity[]> {
    return IssueActivityModel.find({ issueId: new Types.ObjectId(issueId) })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('actorUserId', 'firstName lastName username avatarUrl')
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueActivityModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
