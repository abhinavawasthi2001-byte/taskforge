import { Types } from 'mongoose';

import { IssueRelationModel, type IIssueRelation, type RelationType } from '@/models/issueRelation.model';

export const issueRelationRepository = {
  create(data: Partial<IIssueRelation>): Promise<IIssueRelation> {
    return IssueRelationModel.create(data);
  },

  async delete(
    issueId: Types.ObjectId | string,
    relatedIssueId: Types.ObjectId | string,
    type: string,
  ): Promise<void> {
    await IssueRelationModel.deleteOne({
      issueId: new Types.ObjectId(issueId),
      relatedIssueId: new Types.ObjectId(relatedIssueId),
      type: type as RelationType,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueRelationModel.deleteOne({ _id: id }).exec();
  },

  async listForIssue(issueId: Types.ObjectId | string): Promise<IIssueRelation[]> {
    const id = new Types.ObjectId(issueId);
    return IssueRelationModel.find({ $or: [{ issueId: id }, { relatedIssueId: id }] })
      .populate('issueId', 'key title issueType statusId priorityId assigneeId')
      .populate('relatedIssueId', 'key title issueType statusId priorityId assigneeId')
      .exec();
  },

  async deleteByIssueId(issueId: Types.ObjectId | string): Promise<void> {
    const id = new Types.ObjectId(issueId);
    await IssueRelationModel.deleteMany({ $or: [{ issueId: id }, { relatedIssueId: id }] }).exec();
  },
};
