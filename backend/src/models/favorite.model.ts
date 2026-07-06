import { Schema, model, type Document, type Types } from 'mongoose';

export interface IFavorite extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  targetType: 'issue' | 'project' | 'board' | 'search';
  targetId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const favoriteSchema = new Schema<IFavorite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    targetType: {
      type: String,
      enum: ['issue', 'project', 'board', 'search'],
      required: true,
      index: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
  },
  { timestamps: true },
);

// Prevent duplicate favorites bookmarking
favoriteSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

export const FavoriteModel = model<IFavorite>('Favorite', favoriteSchema);
