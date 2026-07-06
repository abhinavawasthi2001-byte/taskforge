import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueChecklist extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  title: string;
  isCompleted: boolean;
  order: number;
  parentId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const issueChecklistSchema = new Schema<IIssueChecklist>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    isCompleted: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    parentId: { type: Schema.Types.ObjectId, ref: 'IssueChecklist', default: null, index: true },
  },
  { timestamps: true },
);

export const IssueChecklistModel = model<IIssueChecklist>('IssueChecklist', issueChecklistSchema);
