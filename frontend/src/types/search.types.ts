import type { IssueType } from '@/types/project.types';
import type { UserSummary } from '@/types/issue.types';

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

/** Board/Project keep their OWN pre-existing favorite/pin mechanism — these generic models cover only what never had one. See `docs/phase-8-search-productivity.md`. */
export const FAVORITABLE_ENTITY_TYPES = ['issue', 'sprint', 'savedSearch'] as const;
export type FavoritableEntityType = (typeof FAVORITABLE_ENTITY_TYPES)[number];

export const PINNABLE_ENTITY_TYPES = ['issue', 'sprint', 'savedSearch'] as const;
export type PinnableEntityType = (typeof PINNABLE_ENTITY_TYPES)[number];

export const RECENT_ITEM_ENTITY_TYPES = ['issue', 'project', 'board', 'sprint', 'release'] as const;
export type RecentItemEntityType = (typeof RECENT_ITEM_ENTITY_TYPES)[number];

/** Only `private`/`workspace` — no cross-tenant "Public" option in this multi-tenant app. See `docs/phase-8-search-productivity.md`. */
export const SAVED_SEARCH_VISIBILITIES = ['private', 'workspace'] as const;
export type SavedSearchVisibility = (typeof SAVED_SEARCH_VISIBILITIES)[number];

export interface SearchWorkspaceHit {
  id: string;
  name: string;
  slug: string;
}

export interface SearchProjectHit {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
}

export interface SearchIssueHit {
  id: string;
  workspaceId: string;
  projectId: string;
  projectKey: string;
  key: string;
  title: string;
  type: IssueType;
}

export interface SearchBoardHit {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
}

export interface SearchSprintHit {
  id: string;
  workspaceId: string;
  projectId: string;
  boardId: string;
  name: string;
  status: string;
}

export interface SearchReleaseHit {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  version: string;
}

export interface SearchUserHit {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

export interface SearchCommentHit {
  id: string;
  issueId: string;
  issueKey: string;
  issueTitle: string;
  projectId: string;
  snippet: string;
  author: UserSummary | null;
  createdAt: string;
}

export interface GlobalSearchResult {
  query: string;
  workspaces?: SearchWorkspaceHit[];
  projects?: SearchProjectHit[];
  issues?: SearchIssueHit[];
  boards?: SearchBoardHit[];
  sprints?: SearchSprintHit[];
  releases?: SearchReleaseHit[];
  users?: SearchUserHit[];
  comments?: SearchCommentHit[];
}

export interface AdvancedIssueSearchResult {
  items: SearchIssueHit[];
  nextCursor: string | null;
}

export interface SavedSearch {
  id: string;
  workspaceId: string;
  projectId: string | null;
  userId: string;
  owner: UserSummary;
  name: string;
  entityType: 'issue';
  queryString: string;
  visibility: SavedSearchVisibility;
  order: number;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecentSearch {
  id: string;
  entityType: string;
  queryString: string;
  searchedAt: string;
}

/** `null` when stale (target deleted). Otherwise just enough ids to build a real `ROUTES.*` link without a second round-trip. */
export interface EntityRoute {
  workspaceId: string;
  projectId?: string;
  boardId?: string;
}

export interface FavoriteEntry {
  id: string;
  entityType: string;
  entityId: string;
  isStale: boolean;
  title: string;
  subtitle: string;
  route: EntityRoute | null;
  createdAt: string;
}

export interface PinnedEntry {
  id: string;
  entityType: string;
  entityId: string;
  order: number;
  isStale: boolean;
  title: string;
  subtitle: string;
  route: EntityRoute | null;
  createdAt: string;
}

export interface RecentItemEntry {
  id: string;
  entityType: SearchableEntityType;
  entityId: string;
  workspaceId: string;
  viewedAt: string;
  title: string;
  subtitle: string;
  route: EntityRoute | null;
  isStale: boolean;
}

export interface CommandHistoryEntry {
  id: string;
  commandId: string;
  label: string;
  executedAt: string;
}
