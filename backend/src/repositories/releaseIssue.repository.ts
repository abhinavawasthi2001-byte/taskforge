import { Types } from 'mongoose';

import { ReleaseIssueModel, type IReleaseIssue } from '@/models/releaseIssue.model';

export const releaseIssueRepository = {
  findByReleaseAndIssue(
    releaseId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<IReleaseIssue | null> {
    return ReleaseIssueModel.findOne({ releaseId, issueId }).exec();
  },

  listForRelease(releaseId: Types.ObjectId | string): Promise<IReleaseIssue[]> {
    return ReleaseIssueModel.find({ releaseId }).sort({ addedAt: -1 }).exec();
  },

  countForRelease(releaseId: Types.ObjectId | string): Promise<number> {
    return ReleaseIssueModel.countDocuments({ releaseId }).exec();
  },

  attach(
    releaseId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
    projectId: Types.ObjectId | string,
  ): Promise<IReleaseIssue> {
    return ReleaseIssueModel.findOneAndUpdate(
      { releaseId, issueId },
      { $setOnInsert: { projectId, addedAt: new Date() } },
      { new: true, upsert: true },
    ).exec() as Promise<IReleaseIssue>;
  },

  async detach(
    releaseId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<void> {
    await ReleaseIssueModel.deleteOne({ releaseId, issueId }).exec();
  },

  async deleteAllForRelease(releaseId: Types.ObjectId | string): Promise<void> {
    await ReleaseIssueModel.deleteMany({ releaseId }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await ReleaseIssueModel.deleteMany({ issueId }).exec();
  },
};
