import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * One row per DISTINCT query a user has run — upserted (not re-inserted)
 * on repeat, bumping `searchedAt` to now. This is what makes "Recent
 * Searches" behave the way every real search box does: re-running the
 * same search moves it back to the top instead of listing it five times.
 * Trimmed to `RECENT_SEARCH_LIMIT_PER_USER` per user in the repository —
 * this is a UX convenience list, not an audit log.
 */
export interface IRecentSearch extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  /** `'global'` for a Cmd/Ctrl+K palette search, or a `SearchableEntityType` for a scoped one (e.g. the Advanced Issue Search bar). */
  entityType: string;
  queryString: string;
  searchedAt: Date;
}

const recentSearchSchema = new Schema<IRecentSearch>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  entityType: { type: String, required: true },
  queryString: { type: String, required: true, trim: true, maxlength: 2000 },
  searchedAt: { type: Date, required: true },
});

recentSearchSchema.index({ userId: 1, entityType: 1, queryString: 1 }, { unique: true });
recentSearchSchema.index({ userId: 1, searchedAt: -1 });

export const RecentSearchModel = model<IRecentSearch>('RecentSearch', recentSearchSchema);
