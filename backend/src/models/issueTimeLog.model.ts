import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueTimeLog extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  userId: Types.ObjectId;
  timeSpentSeconds: number;
  description: string | null;
  loggedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const issueTimeLogSchema = new Schema<IIssueTimeLog>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    timeSpentSeconds: { type: Number, required: true },
    description: { type: String, default: null, trim: true, maxlength: 500 },
    loggedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const IssueTimeLogModel = model<IIssueTimeLog>('IssueTimeLog', issueTimeLogSchema);
