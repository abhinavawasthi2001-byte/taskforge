import { Schema, model, type Document, type Types } from 'mongoose';

export interface IMention extends Document<Types.ObjectId> {
  userId: Types.ObjectId; // Mentioned user
  authorId: Types.ObjectId; // User who mentioned
  workspaceId: Types.ObjectId;
  targetType: 'issue' | 'comment';
  targetId: Types.ObjectId;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const mentionSchema = new Schema<IMention>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    targetType: { type: String, enum: ['issue', 'comment'], required: true, index: true },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export const MentionModel = model<IMention>('Mention', mentionSchema);
