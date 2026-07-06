import { Schema, model, type Document, type Types } from 'mongoose';

export const SPRINT_STATUSES = ['planning', 'active', 'completed', 'cancelled'] as const;
export type SprintStatus = (typeof SPRINT_STATUSES)[number];

export interface ISprint extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  name: string;
  goal: string;
  description: string;
  startDate: Date | null;
  endDate: Date | null;
  durationWeeks: number;
  status: SprintStatus;
  capacityPoints: number;
  velocityCompletedPoints: number | null;
  workingDaysCount: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const sprintSchema = new Schema<ISprint>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    goal: { type: String, default: '', trim: true, maxlength: 300 },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    durationWeeks: { type: Number, default: 2, min: 1 },
    status: { type: String, enum: SPRINT_STATUSES, default: 'planning', index: true },
    capacityPoints: { type: Number, default: 0, min: 0 },
    velocityCompletedPoints: { type: Number, default: null },
    workingDaysCount: { type: Number, default: 10, min: 0 },
    isArchived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

sprintSchema.index({ projectId: 1, status: 1 });

export const SprintModel = model<ISprint>('Sprint', sprintSchema);
