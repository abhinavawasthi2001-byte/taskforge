import { Schema, model, type Document, type Types } from 'mongoose';

export interface INotification extends Document<Types.ObjectId> {
  userId: Types.ObjectId; // Recipient user
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  title: string;
  message: string;
  type: string; // e.g. 'issue:assigned', 'issue:mention', 'sprint:started'
  targetType: 'issue' | 'project' | 'sprint' | 'release' | 'workspace' | 'announcement';
  targetId: Types.ObjectId;
  isRead: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    type: { type: String, required: true, index: true },
    targetType: {
      type: String,
      enum: ['issue', 'project', 'sprint', 'release', 'workspace', 'announcement'],
      required: true,
      index: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    isRead: { type: Boolean, default: false, index: true },
    isArchived: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export const NotificationModel = model<INotification>('Notification', notificationSchema);
