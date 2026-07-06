import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueHistory extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  field: string;
  oldValue: any;
  newValue: any;
  oldValueLabel: string | null;
  newValueLabel: string | null;
  createdAt: Date;
}

const issueHistorySchema = new Schema<IIssueHistory>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    field: { type: String, required: true },
    oldValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
    oldValueLabel: { type: String, default: null },
    newValueLabel: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const IssueHistoryModel = model<IIssueHistory>('IssueHistory', issueHistorySchema);
