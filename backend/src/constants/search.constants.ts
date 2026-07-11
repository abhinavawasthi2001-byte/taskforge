/**
 * Every entity type Global Search can return a result for. "Workspace" is
 * included so the Cmd/Ctrl+K palette can jump between workspaces the same
 * way it jumps to a project/issue. "Document" is deliberately NOT included
 * — this app has no Document model/content yet (the sidebar's `/documents`
 * link has been a placeholder route since Phase 1); searching something
 * that doesn't exist would mean faking results, which this app's
 * established honest-data principle rules out. See docs/phase-8-search.md.
 */
export const SEARCHABLE_ENTITY_TYPES = [
  'workspace',
  'project',
  'issue',
  'board',
  'sprint',
  'release',
  'user',
  'comment',
] as const;
export type SearchableEntityType = (typeof SEARCHABLE_ENTITY_TYPES)[number];

/**
 * Entity types the NEW generic `Favorite`/`PinnedItem` models cover.
 * Board (`favoritedByUserIds`/`pinnedByUserIds` arrays) and Project
 * (`ProjectMember.isFavorite`/`isPinned`) already have their OWN
 * favorite/pin mechanisms from Phases 4/6 — those are left untouched
 * ("don't modify previous phases"). The generic models exist for entity
 * types that have never had one: Issues (a genuinely new capability this
 * phase adds), Sprints, and Saved Searches. The "My Favorites"/"Pinned
 * Items" pages read from BOTH the generic models AND the two legacy
 * mechanisms and merge the results — see `favorite.service.ts`/
 * `pinnedItem.service.ts`.
 */
export const FAVORITABLE_ENTITY_TYPES = ['issue', 'sprint', 'savedSearch'] as const;
export type FavoritableEntityType = (typeof FAVORITABLE_ENTITY_TYPES)[number];

export const PINNABLE_ENTITY_TYPES = ['issue', 'sprint', 'savedSearch'] as const;
export type PinnableEntityType = (typeof PINNABLE_ENTITY_TYPES)[number];

/** What `RecentItem` tracks a "view" of — deliberately excludes User/Comment (viewing a person or a single comment isn't a meaningful "recent page" the way opening an issue/project is). */
export const RECENT_ITEM_ENTITY_TYPES = ['issue', 'project', 'board', 'sprint', 'release'] as const;
export type RecentItemEntityType = (typeof RECENT_ITEM_ENTITY_TYPES)[number];

/**
 * Only `private`/`workspace` — the spec's own "Public" visibility option
 * is deliberately NOT implemented. This app is multi-tenant (Workspace is
 * the tenant boundary everywhere else — Phase 3), so a genuinely "public"
 * saved search would leak one tenant's query (and by extension, a hint of
 * their issue/label/sprint naming) to every OTHER tenant with no
 * workspace membership check at all. That directly contradicts this
 * phase's own "Never return unauthorized data" mandate, so it's narrowed
 * to the two visibility levels that don't cross a tenant boundary.
 */
export const SAVED_SEARCH_VISIBILITIES = ['private', 'workspace'] as const;
export type SavedSearchVisibility = (typeof SAVED_SEARCH_VISIBILITIES)[number];

/**
 * What a `SavedSearch`'s `queryString` is parsed/executed against.
 * Only `issue` in v1 — the query LANGUAGE and its field registry
 * (`utils/queryLanguage/`) are issue-shaped (status/priority/assignee/
 * sprint/epic/...). Extending Saved Search to other entity types later
 * means adding another `entityType` value plus that entity's own field
 * registry, not redesigning this model.
 */
export const SAVED_SEARCH_ENTITY_TYPES = ['issue'] as const;
export type SavedSearchEntityType = (typeof SAVED_SEARCH_ENTITY_TYPES)[number];

/** Bounded history sizes — "recent" lists are a UX convenience, not an audit log; unbounded growth serves no one. Trimmed in the repository on every write. */
export const RECENT_SEARCH_LIMIT_PER_USER = 20;
export const COMMAND_HISTORY_LIMIT_PER_USER = 50;
