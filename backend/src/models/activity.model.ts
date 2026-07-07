import { Schema, model, type Document, type Types } from 'mongoose';

export interface IActivity extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  issueId: Types.ObjectId | null;
  userId: Types.ObjectId; // Actor
  type: string; // e.g. 'issue:created', 'status:changed'
  details: Record<string, any>;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, index: true },
    details: { type: Schema.Types.Mixed, default: {} },
    description: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true },
);

export const ActivityModel = model<IActivity>('Activity', activitySchema);
