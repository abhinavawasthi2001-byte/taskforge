import { Schema, model, type Document, type Types } from 'mongoose';

export interface IPinnedItem extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  targetType: 'project' | 'board' | 'search';
  targetId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const pinnedItemSchema = new Schema<IPinnedItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    targetType: {
      type: String,
      enum: ['project', 'board', 'search'],
      required: true,
      index: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
  },
  { timestamps: true },
);

pinnedItemSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

export const PinnedItemModel = model<IPinnedItem>('PinnedItem', pinnedItemSchema);
