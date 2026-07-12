import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Workspace-scoped announcements ("Team Communication" in the spec).
 * Publishing requires `workspace:manage` (owner/admin) — reusing the
 * existing workspace permission rather than minting a new one, since
 * announcing to a workspace IS managing it (same judgment call as Phase 8
 * adding zero new permissions).
 *
 * At most a handful are active at once, so pinning is a boolean sorted
 * first, not an ordered rank. `expiresAt` lets a time-boxed announcement
 * ("maintenance window Friday") age out of the banner without anyone
 * remembering to delete it — expired rows stay listed on the management
 * page for history.
 */
export interface IAnnouncement extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  authorUserId: Types.ObjectId;
  title: string;
  body: string;
  isPinned: boolean;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const announcementSchema = new Schema<IAnnouncement>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    authorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, default: '', trim: true, maxlength: 5000 },
    isPinned: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

announcementSchema.index({ workspaceId: 1, isPinned: -1, _id: -1 });

export const AnnouncementModel = model<IAnnouncement>('Announcement', announcementSchema);
