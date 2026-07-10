import type { BoardActivityAction, BoardType, BoardVisibility } from '@/constants/board.constants';
import type { IssueType } from '@/constants/project.constants';
import type { UserSummaryDto } from '@/interfaces/issue.interface';
import type { CursorPageDto } from '@/interfaces/workspace.interface';

export type { CursorPageDto };

export interface BoardListItemDto {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  type: BoardType;
  visibility: BoardVisibility;
  owner: UserSummaryDto;
  isArchived: boolean;
  /** Resolved for the REQUESTING user from `favoritedByUserIds`/`pinnedByUserIds` — never the raw arrays themselves. */
  isFavorite: boolean;
  isPinned: boolean;
  columnCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardColumnDto {
  id: string;
  boardId: string;
  name: string;
  color: string;
  icon: string;
  order: number;
  wipLimit: number | null;
  statusIds: string[];
  isDoneColumn: boolean;
  isArchived: boolean;
  /** Non-archived card count currently in this column — resolved via `BoardIssuePosition`, not stored. */
  issueCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardDto extends BoardListItemDto {
  columns: BoardColumnDto[];
}

/**
 * A card's worth of Issue data, shaped for the Kanban surface — the
 * spec's "CARD FEATURES" list. Deliberately narrower than `IssueDto`
 * (no description body, no comments) since a board can render hundreds
 * of these at once.
 */
export interface BoardCardDto {
  id: string;
  key: string;
  title: string;
  type: IssueType;
  statusId: string;
  priorityId: string | null;
  labelIds: string[];
  assignee: UserSummaryDto | null;
  reporterId: string;
  epicId: string | null;
  sprintId: string | null;
  storyPoints: number | null;
  dueDate: string | null;
  commentCount: number;
  attachmentCount: number;
  watcherCount: number;
  /** Aggregated across every checklist on the issue — see `board.service.ts#resolveChecklistProgress`. */
  checklistDone: number;
  checklistTotal: number;
  /** `null` when this card is being rendered inside the Backlog, not a board column. */
  columnId: string | null;
  rank: string;
}

export interface BoardColumnWithCardsDto extends BoardColumnDto {
  cards: BoardCardDto[];
}

export interface BoardDataDto {
  board: BoardDto;
  columns: BoardColumnWithCardsDto[];
}

export interface BoardActivityDto {
  id: string;
  action: BoardActivityAction;
  metadata: Record<string, unknown>;
  actor: UserSummaryDto | null;
  createdAt: string;
}

/**
 * `cycleTimeHours`/`leadTimeHours` are both simplified proxies — this
 * app has no dedicated status-transition log (only `IssueHistory`'s
 * generic field diffs), so:
 *  - Lead time = `completedAt - Issue.createdAt` ("since the ticket was filed").
 *  - Cycle time = `completedAt - BoardIssuePosition.createdAt` ("since work
 *    entered THIS board's flow" — the moment it was first placed in a
 *    column, which for most teams is a reasonable proxy for "work started").
 * Both are `null` when no issues have completed yet (avoids a misleading `0`).
 */
export interface BoardStatisticsDto {
  activeIssues: number;
  completed: number;
  blocked: number;
  cycleTimeHours: number | null;
  leadTimeHours: number | null;
  /** Completed issues per day, averaged over the trailing 30 days. */
  averageCompletionPerDay: number;
  recentActivity: BoardActivityDto[];
}

export interface BoardFilterCriteria {
  assigneeIds?: string[];
  priorityIds?: string[];
  statusIds?: string[];
  reporterIds?: string[];
  labelIds?: string[];
  types?: IssueType[];
  epicIds?: string[];
  sprintIds?: string[];
  dueBefore?: string;
  overdue?: boolean;
}

export interface BoardFilterDto {
  id: string;
  boardId: string;
  ownerId: string;
  name: string;
  criteria: BoardFilterCriteria;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
}
