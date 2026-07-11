import { Schema, model, type Document, type Types } from 'mongoose';

import { RECENT_ITEM_ENTITY_TYPES, type RecentItemEntityType } from '@/constants/search.constants';

/**
 * "Recently viewed" — one row per (user, entity), upserted to bump
 * `viewedAt` on every repeat visit rather than growing unbounded (same
 * "upsert, don't re-insert" pattern `RecentSearch` uses). `workspaceId` is
 * denormalized onto the row (rather than requiring a join back to the
 * entity) purely so "recent items in MY CURRENT workspace" is a single
 * indexed query, not a query-then-filter.
 */
export interface IRecentItem extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  entityType: RecentItemEntityType;
  entityId: Types.ObjectId;
  viewedAt: Date;
}

const recentItemSchema = new Schema<IRecentItem>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  entityType: { type: String, enum: RECENT_ITEM_ENTITY_TYPES, required: true },
  entityId: { type: Schema.Types.ObjectId, required: true },
  viewedAt: { type: Date, required: true },
});

recentItemSchema.index({ userId: 1, entityType: 1, entityId: 1 }, { unique: true });
recentItemSchema.index({ userId: 1, workspaceId: 1, viewedAt: -1 });

export const RecentItemModel = model<IRecentItem>('RecentItem', recentItemSchema);
