import { Schema, model, type Document, type Types } from 'mongoose';

/** One entry per user per calendar day per sprint — `date` is truncated to midnight UTC at write time so the unique index is exact, not a range query. */
export interface ISprintStandup extends Document<Types.ObjectId> {
  sprintId: Types.ObjectId;
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  date: Date;
  yesterday: string;
  today: string;
  blockers: string;
  createdAt: Date;
  updatedAt: Date;
}

const sprintStandupSchema = new Schema<ISprintStandup>(
  {
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },
    yesterday: { type: String, default: '', trim: true, maxlength: 1000 },
    today: { type: String, default: '', trim: true, maxlength: 1000 },
    blockers: { type: String, default: '', trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

sprintStandupSchema.index({ sprintId: 1, userId: 1, date: 1 }, { unique: true });
sprintStandupSchema.index({ sprintId: 1, date: -1 });

export const SprintStandupModel = model<ISprintStandup>('SprintStandup', sprintStandupSchema);
