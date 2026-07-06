import { Types } from 'mongoose';

import { IssueHistoryModel, type IIssueHistory } from '@/models/issueHistory.model';

export const issueHistoryRepository = {
  create(data: Partial<IIssueHistory>): Promise<IIssueHistory> {
    return IssueHistoryModel.create(data);
  },

  async listForIssue(issueId: Types.ObjectId | string): Promise<IIssueHistory[]> {
    return IssueHistoryModel.find({ issueId: new Types.ObjectId(issueId) })
      .sort({ createdAt: -1 })
      .populate('actorUserId', 'firstName lastName username avatarUrl')
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueHistoryModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
