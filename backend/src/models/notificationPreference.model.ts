import { Schema, model, type Document, type Types } from 'mongoose';

export interface IProjectPreference {
  projectId: Types.ObjectId;
  email: boolean;
  push: boolean;
  inApp: boolean;
  type: 'all' | 'mentions_only' | 'assigned_only' | 'none';
}

export interface INotificationPreference extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  globalEmail: boolean;
  globalPush: boolean;
  globalInApp: boolean;
  projectPreferences: IProjectPreference[];
  digest: 'none' | 'daily' | 'weekly';
  createdAt: Date;
  updatedAt: Date;
}

const projectPreferenceSchema = new Schema<IProjectPreference>({
  projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
  email: { type: Boolean, default: true },
  push: { type: Boolean, default: true },
  inApp: { type: Boolean, default: true },
  type: {
    type: String,
    enum: ['all', 'mentions_only', 'assigned_only', 'none'],
    default: 'all',
  },
});

const notificationPreferenceSchema = new Schema<INotificationPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    globalEmail: { type: Boolean, default: true },
    globalPush: { type: Boolean, default: true },
    globalInApp: { type: Boolean, default: true },
    projectPreferences: [projectPreferenceSchema],
    digest: { type: String, enum: ['none', 'daily', 'weekly'], default: 'none' },
  },
  { timestamps: true },
);

notificationPreferenceSchema.index({ userId: 1, workspaceId: 1 }, { unique: true });

export const NotificationPreferenceModel = model<INotificationPreference>(
  'NotificationPreference',
  notificationPreferenceSchema,
);
