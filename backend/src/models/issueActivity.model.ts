import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Human-readable timeline feed ("Alice changed status to Done") — same
 * shape and reasoning as `ProjectActivity` (Phase 3/4). Distinct from
 * `IssueHistory` (the field-level old/new-value audit log the spec's
 * "AUDIT LOG" section separately asks for): this one renders as
 * sentences on the Activity tab, that one renders as a diff table on the
 * History tab. Both are written from the same call site in
 * `issue.service.ts#update` but serve different UIs — see
 * docs/phase-5-issues.md.
 */
export interface IIssueActivity extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const issueActivitySchema = new Schema<IIssueActivity>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

issueActivitySchema.index({ issueId: 1, _id: -1 });

export const IssueActivityModel = model<IIssueActivity>('IssueActivity', issueActivitySchema);
