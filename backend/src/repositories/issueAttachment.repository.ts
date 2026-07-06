import { Types } from 'mongoose';

import { IssueAttachmentModel, type IIssueAttachment } from '@/models/issueAttachment.model';

export const issueAttachmentRepository = {
  create(data: Partial<IIssueAttachment>): Promise<IIssueAttachment> {
    return IssueAttachmentModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueAttachment | null> {
    return IssueAttachmentModel.findById(id).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueAttachmentModel.deleteOne({ _id: id }).exec();
  },

  async listForIssue(issueId: Types.ObjectId | string): Promise<IIssueAttachment[]> {
    return IssueAttachmentModel.find({ issueId: new Types.ObjectId(issueId) })
      .sort({ createdAt: -1 })
      .populate('uploaderId', 'firstName lastName username avatarUrl')
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueAttachmentModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
