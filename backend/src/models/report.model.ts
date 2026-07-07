import { Schema, model, type Document, type Types } from 'mongoose';

export interface IReport extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  userId: Types.ObjectId; // Creator
  title: string;
  type: string; // e.g. 'time_tracking', 'velocity', 'burndown'
  filters: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    type: { type: String, required: true, index: true },
    filters: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

export const ReportModel = model<IReport>('Report', reportSchema);
