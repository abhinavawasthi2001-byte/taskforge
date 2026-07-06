import { Schema, model, type Document, type Types } from 'mongoose';

export interface ISprintVelocity extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  sprintId: Types.ObjectId;
  committedPoints: number;
  completedPoints: number;
  createdAt: Date;
  updatedAt: Date;
}

const sprintVelocitySchema = new Schema<ISprintVelocity>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', required: true, unique: true },
    committedPoints: { type: Number, default: 0, min: 0 },
    completedPoints: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export const SprintVelocityModel = model<ISprintVelocity>('SprintVelocity', sprintVelocitySchema);
