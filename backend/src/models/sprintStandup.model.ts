import { Schema, model, type Document, type Types } from 'mongoose';

export interface ISprintStandup extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  userId: Types.ObjectId;
  yesterday: string;
  today: string;
  blockers: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sprintStandupSchema = new Schema<ISprintStandup>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    yesterday: { type: String, required: true, trim: true, maxlength: 1000 },
    today: { type: String, required: true, trim: true, maxlength: 1000 },
    blockers: { type: String, default: '', trim: true, maxlength: 500 },
    date: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

sprintStandupSchema.index({ sprintId: 1, userId: 1, date: 1 });

export const SprintStandupModel = model<ISprintStandup>('SprintStandup', sprintStandupSchema);
