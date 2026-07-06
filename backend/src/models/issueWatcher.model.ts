import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueWatcher extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const issueWatcherSchema = new Schema<IIssueWatcher>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

issueWatcherSchema.index({ issueId: 1, userId: 1 }, { unique: true });

export const IssueWatcherModel = model<IIssueWatcher>('IssueWatcher', issueWatcherSchema);
