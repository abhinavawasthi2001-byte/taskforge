import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Backs BOTH the spec's "Watchers" section (Add/Remove/Notify Watcher)
 * and its "Followers" section (Follow/Unfollow) — they're the same
 * feature under two names (watching an issue notifies you of activity,
 * exactly what "following" means everywhere else in the spec), so
 * there's one model and one set of endpoints rather than two. See
 * docs/phase-5-issues.md for the reconciliation.
 */
export interface IIssueWatcher extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
}

const issueWatcherSchema = new Schema<IIssueWatcher>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

issueWatcherSchema.index({ issueId: 1, userId: 1 }, { unique: true });
issueWatcherSchema.index({ userId: 1 });

export const IssueWatcherModel = model<IIssueWatcher>('IssueWatcher', issueWatcherSchema);
