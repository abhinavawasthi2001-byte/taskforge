import type { IssueType } from '@/constants/project.constants';
import type { SavedSearchEntityType, SavedSearchVisibility, SearchableEntityType } from '@/constants/search.constants';
import type { SprintStatus } from '@/constants/sprint.constants';
import type { UserSummaryDto } from '@/interfaces/issue.interface';

/**
 * One explicit DTO per searchable entity, rather than a single generic
 * `{entityType, title, subtitle, ...}` union — matches this app's
 * established preference for explicit, discoverable DTO shapes (e.g.
 * `BoardCardDto`/`IssueListItemDto`) over a loosely-typed blob. Every hit
 * carries the ids a frontend route builder needs (e.g. `projectId` on an
 * issue hit) so the Command Palette can navigate straight to the right
 * page without a second lookup.
 */
export interface SearchWorkspaceHitDto {
  id: string;
  name: string;
  slug: string;
}

export interface SearchProjectHitDto {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
}

export interface SearchIssueHitDto {
  id: string;
  workspaceId: string;
  projectId: string;
  projectKey: string;
  key: string;
  title: string;
  type: IssueType;
}

export interface SearchBoardHitDto {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
}

export interface SearchSprintHitDto {
  id: string;
  workspaceId: string;
  projectId: string;
  boardId: string;
  name: string;
  status: SprintStatus;
}

export interface SearchReleaseHitDto {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  version: string;
}

export interface SearchUserHitDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}

export interface SearchCommentHitDto {
  id: string;
  issueId: string;
  issueKey: string;
  issueTitle: string;
  projectId: string;
  /** A short excerpt around the match, not the full comment — a search result row, not a comment viewer. */
  snippet: string;
  author: UserSummaryDto | null;
  createdAt: string;
}

/**
 * The shape both `/api/search` (caller picks a subset via `entityTypes`)
 * and `/api/search/global` (always all of them, small fixed limit) return
 * — a group is simply omitted (not present as an empty array) when it
 * wasn't requested, so the frontend can tell "not searched" apart from
 * "searched, zero results."
 */
export interface GlobalSearchResultDto {
  query: string;
  workspaces?: SearchWorkspaceHitDto[];
  projects?: SearchProjectHitDto[];
  issues?: SearchIssueHitDto[];
  boards?: SearchBoardHitDto[];
  sprints?: SearchSprintHitDto[];
  releases?: SearchReleaseHitDto[];
  users?: SearchUserHitDto[];
  comments?: SearchCommentHitDto[];
}

/** The Advanced Issue Search / Query Builder result — a normal cursor-paginated issue list, just filtered by a compiled Query Language expression instead of `issueRepository`'s fixed filter fields. */
export interface AdvancedIssueSearchResultDto {
  items: SearchIssueHitDto[];
  nextCursor: string | null;
}

export interface SavedSearchDto {
  id: string;
  workspaceId: string;
  projectId: string | null;
  userId: string;
  owner: UserSummaryDto;
  name: string;
  entityType: SavedSearchEntityType;
  queryString: string;
  visibility: SavedSearchVisibility;
  order: number;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecentSearchDto {
  id: string;
  entityType: string;
  queryString: string;
  searchedAt: string;
}

/** `route` is `null` when stale — nothing to link to. Otherwise carries just enough ids for the frontend to build a real link without a second round-trip; see `entitySummary.service.ts`. */
export interface EntityRouteDto {
  workspaceId: string;
  projectId?: string;
  boardId?: string;
}

export interface FavoriteDto {
  id: string;
  entityType: string;
  entityId: string;
  /** `true` when the favorited target could no longer be resolved (deleted since it was favorited) — the row is still shown, just without live details. */
  isStale: boolean;
  title: string;
  subtitle: string;
  route: EntityRouteDto | null;
  createdAt: string;
}

export interface PinnedItemDto {
  id: string;
  entityType: string;
  entityId: string;
  order: number;
  isStale: boolean;
  title: string;
  subtitle: string;
  route: EntityRouteDto | null;
  createdAt: string;
}

/** A `RecentItem` hydrated with just enough of its target entity to render a row — same "resolve then render" shape `BoardCardDto` uses, kept intentionally thin. */
export interface RecentItemDto {
  id: string;
  entityType: SearchableEntityType;
  entityId: string;
  workspaceId: string;
  viewedAt: string;
  title: string;
  subtitle: string;
  route: EntityRouteDto | null;
  /** `true` when the target could no longer be resolved (deleted since it was viewed) — the row is still shown (it's a fact "you viewed X"), just without live details. */
  isStale: boolean;
}

export interface CommandHistoryEntryDto {
  id: string;
  commandId: string;
  label: string;
  executedAt: string;
}
