import { Schema, model, type Document, type Types } from 'mongoose';

export const RELATION_TYPES = [
  'parent',
  'child',
  'blocks',
  'blocked_by',
  'duplicate',
  'related',
  'depends_on',
  'relates_to',
] as const;

export type RelationType = (typeof RELATION_TYPES)[number];

export interface IIssueRelation extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  relatedIssueId: Types.ObjectId;
  type: RelationType;
  createdAt: Date;
  updatedAt: Date;
}

const issueRelationSchema = new Schema<IIssueRelation>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    relatedIssueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    type: { type: String, enum: RELATION_TYPES, required: true },
  },
  { timestamps: true },
);

issueRelationSchema.index({ issueId: 1, relatedIssueId: 1, type: 1 }, { unique: true });

export const IssueRelationModel = model<IIssueRelation>('IssueRelation', issueRelationSchema);
