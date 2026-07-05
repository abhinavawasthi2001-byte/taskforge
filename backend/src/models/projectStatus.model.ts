import { Schema, model, type Document, type Types } from 'mongoose';

import {
  DEFAULT_STATUS_COLOR,
  STATUS_CATEGORIES,
  type StatusCategory,
} from '@/constants/project.constants';

/**
 * A project's custom issue-workflow status (e.g. "In Review") — NOT the
 * project's own lifecycle stage, which is `Project.status`
 * (`ProjectLifecycleStatus`). Seeded per project at creation (from the
 * chosen template, or `DEFAULT_STATUSES` for a blank project); fully
 * editable afterward via the Statuses settings tab.
 */
export interface IProjectStatus extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  name: string;
  color: string;
  category: StatusCategory;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const projectStatusSchema = new Schema<IProjectStatus>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    color: { type: String, default: DEFAULT_STATUS_COLOR, trim: true, maxlength: 20 },
    category: { type: String, enum: STATUS_CATEGORIES, required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const ProjectStatusModel = model<IProjectStatus>('ProjectStatus', projectStatusSchema);
