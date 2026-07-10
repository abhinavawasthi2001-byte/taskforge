import type {
  BoardActivityDto,
  BoardCardDto,
  BoardColumnDto,
  BoardDto,
  BoardFilterDto,
  BoardListItemDto,
} from '@/interfaces/board.interface';
import { toUserSummaryDto } from '@/utils/issueMapper.util';
import type { IBoard } from '@/models/board.model';
import type { IBoardColumn } from '@/models/boardColumn.model';
import type { IBoardFilter } from '@/models/boardFilter.model';
import type { IIssue } from '@/models/issue.model';
import type { IUser } from '@/models/user.model';
import type { BoardActivityWithActor } from '@/repositories/boardActivity.repository';

export function toBoardListItemDto(
  board: IBoard,
  owner: IUser,
  requestingUserId: string,
  columnCount: number,
): BoardListItemDto {
  return {
    id: board._id.toString(),
    workspaceId: board.workspaceId.toString(),
    projectId: board.projectId.toString(),
    name: board.name,
    description: board.description,
    icon: board.icon,
    color: board.color,
    type: board.type,
    visibility: board.visibility,
    owner: toUserSummaryDto(owner),
    isArchived: board.isArchived,
    isFavorite: board.favoritedByUserIds.some((id) => id.toString() === requestingUserId),
    isPinned: board.pinnedByUserIds.some((id) => id.toString() === requestingUserId),
    columnCount,
    createdAt: board.createdAt.toISOString(),
    updatedAt: board.updatedAt.toISOString(),
  };
}

export function toBoardColumnDto(column: IBoardColumn, issueCount: number): BoardColumnDto {
  return {
    id: column._id.toString(),
    boardId: column.boardId.toString(),
    name: column.name,
    color: column.color,
    icon: column.icon,
    order: column.order,
    wipLimit: column.wipLimit,
    statusIds: column.statusIds.map((id) => id.toString()),
    isDoneColumn: column.isDoneColumn,
    isArchived: column.isArchived,
    issueCount,
    createdAt: column.createdAt.toISOString(),
    updatedAt: column.updatedAt.toISOString(),
  };
}

export function toBoardDto(
  board: IBoard,
  owner: IUser,
  requestingUserId: string,
  columns: BoardColumnDto[],
): BoardDto {
  return {
    ...toBoardListItemDto(board, owner, requestingUserId, columns.length),
    columns,
  };
}

export function toBoardCardDto(
  issue: IIssue,
  position: { columnId: string | null; rank: string },
  assignee: IUser | null,
  checklist: { done: number; total: number },
): BoardCardDto {
  return {
    id: issue._id.toString(),
    key: issue.key,
    title: issue.title,
    type: issue.type,
    statusId: issue.statusId.toString(),
    priorityId: issue.priorityId ? issue.priorityId.toString() : null,
    labelIds: issue.labelIds.map((id) => id.toString()),
    assignee: assignee ? toUserSummaryDto(assignee) : null,
    reporterId: issue.reporterId.toString(),
    epicId: issue.epicId ? issue.epicId.toString() : null,
    sprintId: issue.sprintId ? issue.sprintId.toString() : null,
    storyPoints: issue.storyPoints,
    dueDate: issue.dueDate ? issue.dueDate.toISOString() : null,
    commentCount: issue.commentCount,
    attachmentCount: issue.attachmentCount,
    watcherCount: issue.watcherCount,
    checklistDone: checklist.done,
    checklistTotal: checklist.total,
    columnId: position.columnId,
    rank: position.rank,
  };
}

export function toBoardActivityDto(activity: BoardActivityWithActor): BoardActivityDto {
  return {
    id: activity._id.toString(),
    action: activity.action,
    metadata: activity.metadata,
    actor: activity.actorUserId
      ? {
          id: activity.actorUserId._id.toString(),
          firstName: activity.actorUserId.firstName,
          lastName: activity.actorUserId.lastName,
          email: '',
          avatarUrl: activity.actorUserId.avatarUrl,
        }
      : null,
    createdAt: activity.createdAt.toISOString(),
  };
}

export function toBoardFilterDto(filter: IBoardFilter): BoardFilterDto {
  return {
    id: filter._id.toString(),
    boardId: filter.boardId.toString(),
    ownerId: filter.userId.toString(),
    name: filter.name,
    criteria: filter.criteria,
    isShared: filter.isShared,
    createdAt: filter.createdAt.toISOString(),
    updatedAt: filter.updatedAt.toISOString(),
  };
}
