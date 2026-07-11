import { Schema, model, type Document, type Types } from 'mongoose';

/** The spec's "Sprint Goals: Multiple Goals" — `Sprint.goal` is a single quick-glance line; a sprint can additionally track several discrete, individually-completable goals here. "Goal Progress"/"Completion %" are derived (`isCompleted` count / total), never stored. */
export interface ISprintGoal extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  text: string;
  isCompleted: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const sprintGoalSchema = new Schema<ISprintGoal>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    text: { type: String, required: true, trim: true, maxlength: 300 },
    isCompleted: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

sprintGoalSchema.index({ sprintId: 1, order: 1 });

export const SprintGoalModel = model<ISprintGoal>('SprintGoal', sprintGoalSchema);
