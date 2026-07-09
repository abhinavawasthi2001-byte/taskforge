import { Types } from 'mongoose';

import type { IssueRelationType } from '@/constants/issue.constants';
import { IssueRelationModel, type IIssueRelation } from '@/models/issueRelation.model';

export interface IssueRelationWithIssue {
  _id: Types.ObjectId;
  type: IssueRelationType;
  createdAt: Date;
  relatedIssue: {
    _id: Types.ObjectId;
    key: string;
    title: string;
    type: string;
    statusId: Types.ObjectId;
  };
}

export const issueRelationRepository = {
  create(data: {
    issueId: Types.ObjectId;
    relatedIssueId: Types.ObjectId;
    type: IssueRelationType;
    createdBy: Types.ObjectId;
  }): Promise<IIssueRelation> {
    return IssueRelationModel.create(data);
  },

  find(
    issueId: Types.ObjectId | string,
    relatedIssueId: Types.ObjectId | string,
    type: IssueRelationType,
  ): Promise<IIssueRelation | null> {
    return IssueRelationModel.findOne({ issueId, relatedIssueId, type }).exec();
  },

  listForIssue(issueId: Types.ObjectId | string): Promise<IssueRelationWithIssue[]> {
    return IssueRelationModel.aggregate<IssueRelationWithIssue>([
      { $match: { issueId: new Types.ObjectId(issueId) } },
      {
        $lookup: {
          from: 'issues',
          localField: 'relatedIssueId',
          foreignField: '_id',
          as: 'relatedIssue',
        },
      },
      { $unwind: '$relatedIssue' },
      {
        $project: {
          type: 1,
          createdAt: 1,
          'relatedIssue._id': 1,
          'relatedIssue.key': 1,
          'relatedIssue.title': 1,
          'relatedIssue.type': 1,
          'relatedIssue.statusId': 1,
        },
      },
    ]).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueRelationModel.deleteOne({ _id: id }).exec();
  },

  async deletePair(
    issueId: Types.ObjectId | string,
    relatedIssueId: Types.ObjectId | string,
  ): Promise<void> {
    await IssueRelationModel.deleteMany({
      $or: [
        { issueId, relatedIssueId },
        { issueId: relatedIssueId, relatedIssueId: issueId },
      ],
    }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueRelationModel.deleteMany({
      $or: [{ issueId }, { relatedIssueId: issueId }],
    }).exec();
  },
};
