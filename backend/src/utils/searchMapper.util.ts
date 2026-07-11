import type {
  CommandHistoryEntryDto,
  FavoriteDto,
  PinnedItemDto,
  RecentItemDto,
  RecentSearchDto,
  SavedSearchDto,
  SearchBoardHitDto,
  SearchCommentHitDto,
  SearchIssueHitDto,
  SearchProjectHitDto,
  SearchReleaseHitDto,
  SearchSprintHitDto,
  SearchUserHitDto,
  SearchWorkspaceHitDto,
} from '@/interfaces/search.interface';
import { toUserSummaryDto } from '@/utils/issueMapper.util';
import type { IBoard } from '@/models/board.model';
import type { ICommandHistory } from '@/models/commandHistory.model';
import type { IFavorite } from '@/models/favorite.model';
import type { IIssue } from '@/models/issue.model';
import type { CommentSearchHit } from '@/repositories/search.repository';
import type { IPinnedItem } from '@/models/pinnedItem.model';
import type { IProject } from '@/models/project.model';
import type { IRecentItem } from '@/models/recentItem.model';
import type { IRecentSearch } from '@/models/recentSearch.model';
import type { IRelease } from '@/models/release.model';
import type { ISavedSearch } from '@/models/savedSearch.model';
import type { ISprint } from '@/models/sprint.model';
import type { IUser } from '@/models/user.model';
import type { EntitySummary } from '@/services/entitySummary.service';
import type { IWorkspace } from '@/models/workspace.model';

const SNIPPET_RADIUS = 80;

/** Centers a short excerpt on the first match of `term` in `text` — a search result row, not the full comment body. Falls back to the start of the text if the term can't be located verbatim (e.g. it matched via a regex special char this simple indexOf doesn't replicate). */
export function buildSnippet(text: string, term: string): string {
  const index = text.toLowerCase().indexOf(term.toLowerCase());
  if (index === -1) {
    return text.length > SNIPPET_RADIUS * 2 ? `${text.slice(0, SNIPPET_RADIUS * 2)}…` : text;
  }
  const start = Math.max(0, index - SNIPPET_RADIUS);
  const end = Math.min(text.length, index + term.length + SNIPPET_RADIUS);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < text.length ? '…' : '';
  return `${prefix}${text.slice(start, end)}${suffix}`;
}

export function toSearchWorkspaceHitDto(workspace: IWorkspace): SearchWorkspaceHitDto {
  return { id: workspace._id.toString(), name: workspace.name, slug: workspace.slug };
}

export function toSearchProjectHitDto(project: IProject): SearchProjectHitDto {
  return {
    id: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    name: project.name,
    key: project.key,
  };
}

export function toSearchIssueHitDto(issue: IIssue, projectKey: string): SearchIssueHitDto {
  return {
    id: issue._id.toString(),
    workspaceId: issue.workspaceId.toString(),
    projectId: issue.projectId.toString(),
    projectKey,
    key: issue.key,
    title: issue.title,
    type: issue.type,
  };
}

export function toSearchBoardHitDto(board: IBoard): SearchBoardHitDto {
  return {
    id: board._id.toString(),
    workspaceId: board.workspaceId.toString(),
    projectId: board.projectId.toString(),
    name: board.name,
  };
}

export function toSearchSprintHitDto(sprint: ISprint): SearchSprintHitDto {
  return {
    id: sprint._id.toString(),
    workspaceId: sprint.workspaceId.toString(),
    projectId: sprint.projectId.toString(),
    boardId: sprint.boardId.toString(),
    name: sprint.name,
    status: sprint.status,
  };
}

export function toSearchReleaseHitDto(release: IRelease): SearchReleaseHitDto {
  return {
    id: release._id.toString(),
    workspaceId: release.workspaceId.toString(),
    projectId: release.projectId.toString(),
    name: release.name,
    version: release.version,
  };
}

export function toSearchUserHitDto(user: {
  _id: unknown;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
}): SearchUserHitDto {
  return {
    id: String(user._id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
}

export function toSearchCommentHitDto(
  hit: CommentSearchHit,
  term: string,
  author: IUser | null,
): SearchCommentHitDto {
  return {
    id: hit._id.toString(),
    issueId: hit.issueId.toString(),
    issueKey: hit.issueKey,
    issueTitle: hit.issueTitle,
    projectId: hit.projectId.toString(),
    snippet: buildSnippet(hit.bodyText, term),
    author: author ? toUserSummaryDto(author) : null,
    createdAt: hit.createdAt.toISOString(),
  };
}

export function toSavedSearchDto(
  savedSearch: ISavedSearch,
  owner: IUser,
  isFavorite: boolean,
  isPinned: boolean,
): SavedSearchDto {
  return {
    id: savedSearch._id.toString(),
    workspaceId: savedSearch.workspaceId.toString(),
    projectId: savedSearch.projectId ? savedSearch.projectId.toString() : null,
    userId: savedSearch.userId.toString(),
    owner: toUserSummaryDto(owner),
    name: savedSearch.name,
    entityType: savedSearch.entityType,
    queryString: savedSearch.queryString,
    visibility: savedSearch.visibility,
    order: savedSearch.order,
    isFavorite,
    isPinned,
    createdAt: savedSearch.createdAt.toISOString(),
    updatedAt: savedSearch.updatedAt.toISOString(),
  };
}

export function toRecentSearchDto(recentSearch: IRecentSearch): RecentSearchDto {
  return {
    id: recentSearch._id.toString(),
    entityType: recentSearch.entityType,
    queryString: recentSearch.queryString,
    searchedAt: recentSearch.searchedAt.toISOString(),
  };
}

export function toFavoriteDto(favorite: IFavorite, resolved: EntitySummary | null): FavoriteDto {
  return {
    id: favorite._id.toString(),
    entityType: favorite.entityType,
    entityId: favorite.entityId.toString(),
    isStale: resolved === null,
    title: resolved?.title ?? 'Deleted item',
    subtitle: resolved?.subtitle ?? '',
    route: resolved?.route ?? null,
    createdAt: favorite.createdAt.toISOString(),
  };
}

export function toPinnedItemDto(pinnedItem: IPinnedItem, resolved: EntitySummary | null): PinnedItemDto {
  return {
    id: pinnedItem._id.toString(),
    entityType: pinnedItem.entityType,
    entityId: pinnedItem.entityId.toString(),
    order: pinnedItem.order,
    isStale: resolved === null,
    title: resolved?.title ?? 'Deleted item',
    subtitle: resolved?.subtitle ?? '',
    route: resolved?.route ?? null,
    createdAt: pinnedItem.createdAt.toISOString(),
  };
}

export function toRecentItemDto(recentItem: IRecentItem, resolved: EntitySummary | null): RecentItemDto {
  return {
    id: recentItem._id.toString(),
    entityType: recentItem.entityType,
    entityId: recentItem.entityId.toString(),
    workspaceId: recentItem.workspaceId.toString(),
    viewedAt: recentItem.viewedAt.toISOString(),
    title: resolved?.title ?? 'Deleted item',
    subtitle: resolved?.subtitle ?? '',
    route: resolved?.route ?? null,
    isStale: resolved === null,
  };
}

export function toCommandHistoryEntryDto(entry: ICommandHistory): CommandHistoryEntryDto {
  return {
    id: entry._id.toString(),
    commandId: entry.commandId,
    label: entry.label,
    executedAt: entry.executedAt.toISOString(),
  };
}
