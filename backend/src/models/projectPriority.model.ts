import { Schema, model, type Document, type Types } from 'mongoose';

import { DEFAULT_PRIORITY_COLOR } from '@/constants/project.constants';

export interface IProjectPriority extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  name: string;
  color: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const projectPrioritySchema = new Schema<IProjectPriority>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    color: { type: String, default: DEFAULT_PRIORITY_COLOR, trim: true, maxlength: 20 },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const ProjectPriorityModel = model<IProjectPriority>(
  'ProjectPriority',
  projectPrioritySchema,
);
