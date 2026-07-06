import { Schema, model, type Document, type Types } from 'mongoose';

export interface ISprintGoal extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  title: string;
  isCompleted: boolean;
  progressPercentage: number;
  createdAt: Date;
  updatedAt: Date;
}

const sprintGoalSchema = new Schema<ISprintGoal>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    isCompleted: { type: Boolean, default: false },
    progressPercentage: { type: Number, default: 0, min: 0, max: 100 },
  },
  { timestamps: true },
);

export const SprintGoalModel = model<ISprintGoal>('SprintGoal', sprintGoalSchema);
