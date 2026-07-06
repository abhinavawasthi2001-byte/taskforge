import { Types, type UpdateQuery } from 'mongoose';

import { IssueCommentModel, type IIssueComment } from '@/models/issueComment.model';

export const issueCommentRepository = {
  create(data: Partial<IIssueComment>): Promise<IIssueComment> {
    return IssueCommentModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueComment | null> {
    return IssueCommentModel.findById(id).exec();
  },

  async findByIdPopulated(id: Types.ObjectId | string): Promise<IIssueComment | null> {
    return IssueCommentModel.findById(id)
      .populate('authorId', 'firstName lastName username email avatarUrl')
      .populate('attachments')
      .exec();
  },

  async updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IIssueComment>,
  ): Promise<IIssueComment | null> {
    return IssueCommentModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueCommentModel.deleteOne({ _id: id }).exec();
  },

  async listForIssue(issueId: Types.ObjectId | string): Promise<IIssueComment[]> {
    return IssueCommentModel.find({ issueId: new Types.ObjectId(issueId) })
      .sort({ createdAt: 1 }) // Chronological order
      .populate('authorId', 'firstName lastName username email avatarUrl')
      .populate('attachments')
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueCommentModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
