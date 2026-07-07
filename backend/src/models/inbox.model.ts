import { Schema, model, type Document, type Types } from 'mongoose';

export interface IInbox extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  issueId: Types.ObjectId;
  isStarred: boolean;
  isRead: boolean;
  isArchived: boolean;
  type: 'assigned' | 'mention' | 'watching' | 'unread';
  createdAt: Date;
  updatedAt: Date;
}

const inboxSchema = new Schema<IInbox>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    isStarred: { type: Boolean, default: false, index: true },
    isRead: { type: Boolean, default: false, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    type: {
      type: String,
      enum: ['assigned', 'mention', 'watching', 'unread'],
      default: 'unread',
      index: true,
    },
  },
  { timestamps: true },
);

inboxSchema.index({ userId: 1, issueId: 1 }, { unique: true });

export const InboxModel = model<IInbox>('Inbox', inboxSchema);
