import { Schema, model, type Document, type Types } from 'mongoose';

export interface IRecentItem extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  targetType: 'project' | 'issue' | 'board' | 'sprint';
  targetId: Types.ObjectId;
  viewedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const recentItemSchema = new Schema<IRecentItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    targetType: {
      type: String,
      enum: ['project', 'issue', 'board', 'sprint'],
      required: true,
      index: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    viewedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

recentItemSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

export const RecentItemModel = model<IRecentItem>('RecentItem', recentItemSchema);
