import { Schema, model, type Document, type Types } from 'mongoose';

import { ISSUE_RELATION_TYPES, type IssueRelationType } from '@/constants/issue.constants';

/**
 * A directed typed edge between two issues. Every relation the user
 * creates produces TWO rows (this one, plus its inverse on the other
 * issue — see `ISSUE_RELATION_INVERSE`) so "what blocks this issue" and
 * "what does this issue block" are both single-collection queries
 * instead of a `$or` scan. Parent/Child hierarchy is NOT here — it's
 * `Issue.parentIssueId`, a single-valued FK, not a many-to-many edge.
 */
export interface IIssueRelation extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  relatedIssueId: Types.ObjectId;
  type: IssueRelationType;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const issueRelationSchema = new Schema<IIssueRelation>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    relatedIssueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true },
    type: { type: String, enum: ISSUE_RELATION_TYPES, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

issueRelationSchema.index({ issueId: 1, relatedIssueId: 1, type: 1 }, { unique: true });

export const IssueRelationModel = model<IIssueRelation>('IssueRelation', issueRelationSchema);
