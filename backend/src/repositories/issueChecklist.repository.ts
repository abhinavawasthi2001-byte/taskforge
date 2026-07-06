import { Types, type UpdateQuery } from 'mongoose';

import { IssueChecklistModel, type IIssueChecklist } from '@/models/issueChecklist.model';

export const issueChecklistRepository = {
  create(data: Partial<IIssueChecklist>): Promise<IIssueChecklist> {
    return IssueChecklistModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueChecklist | null> {
    return IssueChecklistModel.findById(id).exec();
  },

  async updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IIssueChecklist>,
  ): Promise<IIssueChecklist | null> {
    return IssueChecklistModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueChecklistModel.deleteOne({ _id: id }).exec();
  },

  async listForIssue(issueId: Types.ObjectId | string): Promise<IIssueChecklist[]> {
    return IssueChecklistModel.find({ issueId: new Types.ObjectId(issueId) })
      .sort({ order: 1, createdAt: 1 })
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    await IssueChecklistModel.deleteMany({ issueId: new Types.ObjectId(issueId) }).exec();
  },
};
