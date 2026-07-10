import type { IssueType } from '@/types/project.types';
import type { UserSummary } from '@/types/issue.types';
import type { CursorPage } from '@/types/workspace.types';

export type { CursorPage };

export const BOARD_TYPES = ['kanban', 'scrum', 'personal', 'team'] as const;
export type BoardType = (typeof BOARD_TYPES)[number];

export const BOARD_VISIBILITIES = ['project', 'private'] as const;
export type BoardVisibility = (typeof BOARD_VISIBILITIES)[number];

export const BOARD_ACTIVITY_ACTIONS = [
  'board.created',
  'board.updated',
  'board.archived',
  'board.restored',
  'board.duplicated',
  'column.created',
  'column.updated',
  'column.deleted',
  'column.archived',
  'column.restored',
  'columns.reordered',
  'issue.moved',
  'wip_limit.changed',
] as const;
export type BoardActivityAction = (typeof BOARD_ACTIVITY_ACTIONS)[number];

/** Mirrors the backend's `BoardListItemDto` exactly. */
export interface BoardListItem {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  type: BoardType;
  visibility: BoardVisibility;
  owner: UserSummary;
  isArchived: boolean;
  isFavorite: boolean;
  isPinned: boolean;
  columnCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BoardColumn {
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
  issueCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Board extends BoardListItem {
  columns: BoardColumn[];
}

/** A card's worth of Issue data, shaped for the Kanban surface — see the spec's "CARD FEATURES" list. */
export interface BoardCard {
  id: string;
  key: string;
  title: string;
  type: IssueType;
  statusId: string;
  priorityId: string | null;
  labelIds: string[];
  assignee: UserSummary | null;
  reporterId: string;
  epicId: string | null;
  sprintId: string | null;
  storyPoints: number | null;
  dueDate: string | null;
  commentCount: number;
  attachmentCount: number;
  watcherCount: number;
  checklistDone: number;
  checklistTotal: number;
  /** `null` when the card is in the Backlog rather than a board column. */
  columnId: string | null;
  rank: string;
}

export interface BoardColumnWithCards extends BoardColumn {
  cards: BoardCard[];
}

export interface BoardData {
  board: Board;
  columns: BoardColumnWithCards[];
}

export interface BoardActivity {
  id: string;
  action: BoardActivityAction;
  metadata: Record<string, unknown>;
  actor: UserSummary | null;
  createdAt: string;
}

/**
 * `cycleTimeHours`/`leadTimeHours` are simplified proxies (no dedicated
 * status-transition log exists) — see the backend's `BoardStatisticsDto`
 * doc comment for the exact definitions used.
 */
export interface BoardStatistics {
  activeIssues: number;
  completed: number;
  blocked: number;
  cycleTimeHours: number | null;
  leadTimeHours: number | null;
  averageCompletionPerDay: number;
  recentActivity: BoardActivity[];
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

export interface BoardFilter {
  id: string;
  boardId: string;
  ownerId: string;
  name: string;
  criteria: BoardFilterCriteria;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Client-side-only view preferences — swimlane grouping, card density —
 * are deliberately NOT part of this file. They're never persisted to the
 * backend (see `board.model.ts`'s doc comment), matching how the Issues
 * list's table/list/compact view mode is plain component state, not a DTO
 * field. See `components/board/BoardToolbar.tsx`.
 */
export const SWIMLANE_MODES = ['none', 'assignee', 'priority', 'epic', 'type', 'label'] as const;
export type SwimlaneMode = (typeof SWIMLANE_MODES)[number];

export const CARD_DENSITY_MODES = ['compact', 'detailed', 'large'] as const;
export type CardDensityMode = (typeof CARD_DENSITY_MODES)[number];
