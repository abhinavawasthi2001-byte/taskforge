import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * One issue can have multiple named checklists (e.g. "QA steps",
 * "Release checklist") — each is its own document rather than a single
 * embedded array on `Issue`, so adding/reordering items never requires
 * rewriting the whole Issue document. Items nest via `parentItemId`
 * (one level, by UI convention — same as `IssueComment.parentCommentId`);
 * "Progress" is derived (`doneCount`/`items.length`), not stored.
 */
export interface IChecklistItem {
  _id: Types.ObjectId;
  text: string;
  isDone: boolean;
  order: number;
  parentItemId: Types.ObjectId | null;
  completedBy: Types.ObjectId | null;
  completedAt: Date | null;
}

export interface IIssueChecklist extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  title: string;
  order: number;
  items: IChecklistItem[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const checklistItemSchema = new Schema<IChecklistItem>(
  {
    text: { type: String, required: true, trim: true, maxlength: 300 },
    isDone: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    parentItemId: { type: Schema.Types.ObjectId, default: null },
    completedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    completedAt: { type: Date, default: null },
  },
  { _id: true },
);

const issueChecklistSchema = new Schema<IIssueChecklist>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    order: { type: Number, default: 0 },
    items: { type: [checklistItemSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

issueChecklistSchema.index({ issueId: 1, order: 1 });

export const IssueChecklistModel = model<IIssueChecklist>('IssueChecklist', issueChecklistSchema);
