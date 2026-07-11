import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * The authoritative, timestamped record of an issue's sprint membership
 * — `Issue.sprintId` is just a denormalized "which sprint is this in
 * RIGHT NOW" pointer (kept in sync from here), the same "current-state FK
 * + separate history log" split Phase 6 used for `BoardIssuePosition`.
 * One row per (sprint, issue) pair, upserted rather than re-inserted on
 * re-add — `removedAt` toggles back to `null` if an issue leaves and
 * later rejoins the SAME sprint, a deliberate simplification (this app
 * has no requirement to distinguish "removed then re-added twice" from
 * "removed then re-added once" — only current membership + the single
 * commit-time snapshot below matter for burndown/velocity).
 *
 * `committedAtStart`/`storyPointsAtCommit` are set ONCE, at the moment
 * `POST /:id/start` runs (see `sprint.service.ts#start`) — a later edit
 * to the issue's story points must NOT retroactively rewrite the
 * burndown's committed-scope baseline, exactly why this is a snapshot
 * copy rather than a live join to `Issue.storyPoints`.
 */
export interface ISprintIssue extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  issueId: Types.ObjectId;
  projectId: Types.ObjectId;
  addedAt: Date;
  removedAt: Date | null;
  committedAtStart: boolean;
  storyPointsAtCommit: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const sprintIssueSchema = new Schema<ISprintIssue>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    addedAt: { type: Date, required: true },
    removedAt: { type: Date, default: null },
    committedAtStart: { type: Boolean, default: false },
    storyPointsAtCommit: { type: Number, default: null },
  },
  { timestamps: true },
);

sprintIssueSchema.index({ sprintId: 1, issueId: 1 }, { unique: true });
// Powers "current membership" (removedAt: null) and burndown reconstruction queries.
sprintIssueSchema.index({ sprintId: 1, removedAt: 1 });

export const SprintIssueModel = model<ISprintIssue>('SprintIssue', sprintIssueSchema);
