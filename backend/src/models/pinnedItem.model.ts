import { Schema, model, type Document, type Types } from 'mongoose';

import { PINNABLE_ENTITY_TYPES, type PinnableEntityType } from '@/constants/search.constants';

/** Generic pin, the same polymorphic shape as `Favorite` — see that model's doc comment for why Board/Project are excluded (they keep their own pre-existing pin mechanism). `order` lets a user manually reorder their pinned rail, unlike `Favorite` which has no inherent order (a favorites list is just "the set," a pinned rail is a small, deliberately-ordered shortcut bar). */
export interface IPinnedItem extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  entityType: PinnableEntityType;
  entityId: Types.ObjectId;
  order: number;
  createdAt: Date;
}

const pinnedItemSchema = new Schema<IPinnedItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    entityType: { type: String, enum: PINNABLE_ENTITY_TYPES, required: true },
    entityId: { type: Schema.Types.ObjectId, required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

pinnedItemSchema.index({ userId: 1, entityType: 1, entityId: 1 }, { unique: true });
pinnedItemSchema.index({ userId: 1, order: 1 });

export const PinnedItemModel = model<IPinnedItem>('PinnedItem', pinnedItemSchema);
