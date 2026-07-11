import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * A stable historical snapshot written ONCE, when a sprint completes
 * (see `sprint.service.ts#complete`) — velocity-trend charts need a
 * record of "what Sprint 12 committed/delivered" that never changes
 * even if its issues are later reassigned, re-estimated, or deleted.
 * Recomputing this live from `SprintIssue`/`Issue` on every dashboard
 * load would give a technically-live number but a factually WRONG
 * historical one the moment anything about those old issues changes —
 * exactly the same reasoning `BoardActivity`/`IssueHistory` snapshot a
 * display string at write time instead of re-deriving it on read.
 */
export interface ISprintVelocity extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  projectId: Types.ObjectId;
  boardId: Types.ObjectId;
  committedPoints: number;
  completedPoints: number;
  committedIssueCount: number;
  completedIssueCount: number;
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sprintVelocitySchema = new Schema<ISprintVelocity>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, unique: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    committedPoints: { type: Number, required: true, default: 0 },
    completedPoints: { type: Number, required: true, default: 0 },
    committedIssueCount: { type: Number, required: true, default: 0 },
    completedIssueCount: { type: Number, required: true, default: 0 },
    completedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Powers the velocity-trend chart — "last N completed sprints for this board".
sprintVelocitySchema.index({ boardId: 1, completedAt: -1 });

export const SprintVelocityModel = model<ISprintVelocity>('SprintVelocity', sprintVelocitySchema);
