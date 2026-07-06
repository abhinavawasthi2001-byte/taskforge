import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueCounter extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  seq: number;
}

const issueCounterSchema = new Schema<IIssueCounter>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, unique: true },
  seq: { type: Number, default: 0 },
});

export const IssueCounterModel = model<IIssueCounter>('IssueCounter', issueCounterSchema);
