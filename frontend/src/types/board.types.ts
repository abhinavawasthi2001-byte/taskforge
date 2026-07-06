export const BOARD_TYPES = ['kanban', 'scrum', 'personal', 'team'] as const;
export type BoardType = (typeof BOARD_TYPES)[number];

export const BOARD_VISIBILITIES = ['public', 'private'] as const;
export type BoardVisibility = (typeof BOARD_VISIBILITIES)[number];

export interface Board {
  id: string;
  projectId: string;
  workspaceId: string;
  name: string;
  description: string;
  boardType: BoardType;
  icon: string | null;
  color: string;
  visibility: BoardVisibility;
  ownerId: string;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardColumn {
  id: string;
  boardId: string;
  projectId: string;
  statusId: string;
  name: string;
  color: string;
  icon: string | null;
  order: number;
  wipLimit: number | null;
  isDoneColumn: boolean;
  isCollapsed: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BoardIssuePosition {
  id: string;
  boardId: string;
  columnId: string;
  issueId: string;
  order: number;
}

export interface BoardFilter {
  id: string;
  boardId: string;
  userId: string;
  name: string;
  filterData: Record<string, unknown>;
  isDefault: boolean;
  createdAt: string;
}

export interface BoardActivity {
  id: string;
  boardId: string;
  actorId: string | null;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor?: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    avatarUrl: string | null;
  } | null;
}

export interface BoardStats {
  totalIssues: number;
  activeIssues: number;
  completedIssues: number;
  blockedIssues: number;
  columnsCount: number;
}

export interface PopulatedIssue {
  _id: string;
  id?: string;
  key: string;
  title: string;
  issueType: string;
  priorityId: { _id: string; name: string; color: string } | string;
  statusId: { _id: string; name: string; color: string; category: string } | string;
  assigneeId: {
    _id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  } | null;
  labels: Array<{ _id: string; name: string; color: string }>;
  storyPoints: number | null;
  dueDate: string | null;
  sprintId: string | null;
  epicId: string | null;
  parentId: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BoardColumnWithIssues extends BoardColumn {
  issues: Array<{
    positionId: string;
    order: number;
    issue: PopulatedIssue;
  }>;
}

export interface BoardWithIssues {
  columns: BoardColumnWithIssues[];
}

export interface BacklogResult {
  issues: PopulatedIssue[];
  total: number;
}

export type BoardViewMode = 'kanban' | 'list' | 'table' | 'backlog';

export type SwimlanGroupBy = 'assignee' | 'priority' | 'epic' | 'label' | 'none';

export interface BoardFilterParams {
  assigneeIds?: string[];
  priorityIds?: string[];
  statusIds?: string[];
  labelIds?: string[];
  search?: string;
  swimlaneBy?: SwimlanGroupBy;
}
