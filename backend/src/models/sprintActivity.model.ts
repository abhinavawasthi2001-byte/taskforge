import { Schema, model, type Document, type Types } from 'mongoose';

import { SPRINT_ACTIVITY_ACTIONS, type SprintActivityAction } from '@/constants/sprint.constants';

/** Human-sentence activity feed for a sprint — same shape/reasoning as `BoardActivity` (Phase 6). */
export interface ISprintActivity extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  action: SprintActivityAction;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const sprintActivitySchema = new Schema<ISprintActivity>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: SPRINT_ACTIVITY_ACTIONS, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

sprintActivitySchema.index({ sprintId: 1, _id: -1 });

export const SprintActivityModel = model<ISprintActivity>('SprintActivity', sprintActivitySchema);
