import { Schema, model, type Document, type Types } from 'mongoose';

import { DEFAULT_LABEL_COLOR } from '@/constants/project.constants';

export interface IProjectLabel extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  name: string;
  color: string;
  description: string;
  /**
   * Denormalized issue-attachment count. Stays 0 until Issues (Phase 5)
   * exist to increment it; exposed now so the frontend's "Usage Count"
   * column doesn't need a later schema change.
   */
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const projectLabelSchema = new Schema<IProjectLabel>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    color: { type: String, default: DEFAULT_LABEL_COLOR, trim: true, maxlength: 20 },
    description: { type: String, default: '', trim: true, maxlength: 200 },
    usageCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const ProjectLabelModel = model<IProjectLabel>('ProjectLabel', projectLabelSchema);
