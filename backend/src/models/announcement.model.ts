import { Schema, model, type Document, type Types } from 'mongoose';

export interface IAnnouncement extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  userId: Types.ObjectId; // Publisher
  title: string;
  content: string; // Markdown text content
  isPinned: boolean;
  pinnedUntil: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    content: { type: String, required: true, trim: true },
    isPinned: { type: Boolean, default: false, index: true },
    pinnedUntil: { type: Date, default: null },
  },
  { timestamps: true },
);

export const AnnouncementModel = model<IAnnouncement>('Announcement', announcementSchema);
