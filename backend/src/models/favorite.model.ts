import { Schema, model, type Document, type Types } from 'mongoose';

import { FAVORITABLE_ENTITY_TYPES, type FavoritableEntityType } from '@/constants/search.constants';

/**
 * Generic favorite, polymorphic on `{entityType, entityId}` — covers
 * Issue/Sprint/SavedSearch specifically because Board and Project already
 * have their OWN favorite mechanisms predating this phase (see
 * `search.constants.ts`'s doc comment on `FAVORITABLE_ENTITY_TYPES` for
 * why those two are deliberately excluded here rather than migrated).
 */
export interface IFavorite extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  entityType: FavoritableEntityType;
  entityId: Types.ObjectId;
  createdAt: Date;
}

const favoriteSchema = new Schema<IFavorite>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    entityType: { type: String, enum: FAVORITABLE_ENTITY_TYPES, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

favoriteSchema.index({ userId: 1, entityType: 1, entityId: 1 }, { unique: true });
// Powers "all my favorites of type X" without a full collection scan.
favoriteSchema.index({ userId: 1, entityType: 1 });

export const FavoriteModel = model<IFavorite>('Favorite', favoriteSchema);
