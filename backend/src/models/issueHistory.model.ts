import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Field-level audit trail — the spec's "AUDIT LOG" section, kept
 * distinct from `IssueActivity` (see that model's doc comment). One row
 * per UPDATE CALL (not per field) with a `changes` array, so editing
 * three fields at once produces one history entry, not three — matching
 * how the UI presents a single "changed 3 fields" diff card.
 * `oldValueDisplay`/`newValueDisplay` are computed and frozen at write
 * time by the service (which already has the resolved entities — e.g.
 * the status NAME, not just its ObjectId — in hand from the update it
 * just performed), so rendering the History tab never needs a join.
 */
export interface IIssueHistoryChange {
  field: string;
  oldValue: unknown;
  newValue: unknown;
  oldValueDisplay: string | null;
  newValueDisplay: string | null;
}

export interface IIssueHistory extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  changes: IIssueHistoryChange[];
  createdAt: Date;
}

const issueHistoryChangeSchema = new Schema<IIssueHistoryChange>(
  {
    field: { type: String, required: true },
    oldValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
    oldValueDisplay: { type: String, default: null },
    newValueDisplay: { type: String, default: null },
  },
  { _id: false },
);

const issueHistorySchema = new Schema<IIssueHistory>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    changes: { type: [issueHistoryChangeSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

issueHistorySchema.index({ issueId: 1, _id: -1 });

export const IssueHistoryModel = model<IIssueHistory>('IssueHistory', issueHistorySchema);
