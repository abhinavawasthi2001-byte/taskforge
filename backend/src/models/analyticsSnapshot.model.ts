import { Schema, model, type Document, type Types } from 'mongoose';

export interface IAnalyticsSnapshot extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  key: string; // e.g. 'burndown:sprintId', 'velocity:projectId'
  data: Record<string, any>;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const analyticsSnapshotSchema = new Schema<IAnalyticsSnapshot>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    key: { type: String, required: true, index: true },
    data: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, required: true, index: true },
  },
  { timestamps: true },
);

// Create compound index for querying and expiring keys
analyticsSnapshotSchema.index({ workspaceId: 1, key: 1 }, { unique: true });
analyticsSnapshotSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AnalyticsSnapshotModel = model<IAnalyticsSnapshot>(
  'AnalyticsSnapshot',
  analyticsSnapshotSchema,
);
