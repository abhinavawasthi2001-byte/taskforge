import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * "Attach Issues" to a release — a join model rather than a field on
 * `Issue`, matching this app's established preference (Phase 6's
 * `BoardIssuePosition`, this phase's own `SprintIssue`) for keeping an
 * N:M-shaped relationship out of the Issue schema. This is also
 * deliberately how "Fix Version" attachment works here instead of
 * repurposing `Issue.fixVersion` (Phase 5's free-text field, untouched —
 * see docs/phase-7-sprints.md) — an issue can be attached to a release
 * without that legacy field ever being set, and vice versa.
 */
export interface IReleaseIssue extends Document<Types.ObjectId> {
  releaseId: Types.ObjectId;
  issueId: Types.ObjectId;
  projectId: Types.ObjectId;
  addedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const releaseIssueSchema = new Schema<IReleaseIssue>(
  {
    releaseId: { type: Schema.Types.ObjectId, ref: 'Release', required: true, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    addedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

releaseIssueSchema.index({ releaseId: 1, issueId: 1 }, { unique: true });

export const ReleaseIssueModel = model<IReleaseIssue>('ReleaseIssue', releaseIssueSchema);
