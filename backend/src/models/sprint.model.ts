import { Schema, model, type Document, type Types } from 'mongoose';

import { SPRINT_STATUSES, type SprintStatus } from '@/constants/sprint.constants';

/**
 * Scoped to a `Board` (required) — the spec's own hierarchy diagram is
 * Board → Backlog → Sprint, and Phase 6 already gave `Board.type` a
 * `'scrum'` value specifically so a Scrum board would have somewhere to
 * attach its sprints once this phase existed. `startDate`/`endDate` are
 * nullable: a `planning`-status sprint is often created well before its
 * dates are committed (Jira's own UX), and `POST /:id/start` requires
 * them to be set — see `sprint.service.ts#start`.
 */
export interface ISprint extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  boardId: Types.ObjectId;
  name: string;
  /** Single-line primary goal, shown on cards/headers — see `SprintGoal` for the spec's separate "Multiple Goals" checklist. */
  goal: string;
  description: string;
  startDate: Date | null;
  endDate: Date | null;
  status: SprintStatus;
  storyPointCapacity: number | null;
  workingDays: number | null;
  /** Display/creation order among a board's sprints ("Sprint 1", "Sprint 2", ...). */
  order: number;
  isArchived: boolean;
  archivedAt: Date | null;
  completedAt: Date | null;
  cancelledAt: Date | null;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const sprintSchema = new Schema<ISprint>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    goal: { type: String, default: '', trim: true, maxlength: 300 },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    status: { type: String, enum: SPRINT_STATUSES, default: 'planning', index: true },
    storyPointCapacity: { type: Number, default: null, min: 0 },
    workingDays: { type: Number, default: null, min: 1, max: 31 },
    order: { type: Number, default: 0 },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

// Powers the default sprint list for a board (non-archived, ordered).
sprintSchema.index({ boardId: 1, isArchived: 1, order: 1 });
sprintSchema.index({ projectId: 1, status: 1 });
// DB-level enforcement of "only one active sprint per board" — a partial unique index (Mongo can't express "unique among a subset of rows" any other way) backing the same check `sprint.service.ts#start` also does at the application layer before this could ever be hit.
sprintSchema.index(
  { boardId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } },
);
// Added in Phase 8 — see project.model.ts's identical comment on why this sits alongside, not instead of, the current regex-based search.
sprintSchema.index({ name: 'text' });

export const SprintModel = model<ISprint>('Sprint', sprintSchema);
