import { Types } from 'mongoose';

import type { BoardActivityAction } from '@/constants/board.constants';
import type {
  BoardActivityDto,
  BoardCardDto,
  BoardColumnDto,
  BoardColumnWithCardsDto,
  BoardDataDto,
  BoardDto,
  BoardFilterDto,
  BoardListItemDto,
  BoardStatisticsDto,
  CursorPageDto,
} from '@/interfaces/board.interface';
import type { IBoard } from '@/models/board.model';
import type { IBoardColumn } from '@/models/boardColumn.model';
import type { IIssue } from '@/models/issue.model';
import type { IUser } from '@/models/user.model';
import { boardActivityRepository } from '@/repositories/boardActivity.repository';
import { boardColumnRepository } from '@/repositories/boardColumn.repository';
import { boardFilterRepository } from '@/repositories/boardFilter.repository';
import { boardIssuePositionRepository } from '@/repositories/boardIssuePosition.repository';
import { boardRepository } from '@/repositories/board.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { projectRepository } from '@/repositories/project.repository';
import { projectStatusRepository } from '@/repositories/projectStatus.repository';
import { userRepository } from '@/repositories/user.repository';
import { sprintService } from '@/services/sprint.service';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { emitToProject } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import {
  toBoardActivityDto,
  toBoardCardDto,
  toBoardColumnDto,
  toBoardDto,
  toBoardFilterDto,
  toBoardListItemDto,
} from '@/utils/boardMapper.util';
import { rankBetween } from '@/utils/lexorank.util';
import type {
  ActivityQuery,
  BacklogQuery,
  CreateBoardFilterInput,
  CreateBoardInput,
  CreateColumnInput,
  DuplicateBoardInput,
  ListBoardsQuery,
  MoveIssuesInput,
  UpdateBoardFilterInput,
  UpdateBoardInput,
  UpdateColumnInput,
} from '@/validators/board.validators';

/** Mirrors `issue.service.ts`'s own private constant — a column mapped to one of these status categories marks a moved-in issue complete. */
const TERMINAL_STATUS_CATEGORIES = new Set(['done', 'cancelled']);
/** Bounded backlog fetch window — same "bounded, no deep cursor" trade-off `issue.repository.ts` already documents for its `priority`/`status` sort modes. */
const BACKLOG_FETCH_LIMIT = 300;
const DASHBOARD_RECENT_ACTIVITY_LIMIT = 15;
const AVERAGE_COMPLETION_WINDOW_DAYS = 30;

async function requireBoard(boardId: string): Promise<IBoard> {
  const board = await boardRepository.findById(boardId);
  if (!board) throw new ApiError(404, 'Board not found');
  return board;
}

function generateSequentialRanks(prev: string | null, next: string | null, count: number): string[] {
  const ranks: string[] = [];
  let currentPrev = prev;
  for (let i = 0; i < count; i += 1) {
    const rank = rankBetween(currentPrev, next);
    ranks.push(rank);
    currentPrev = rank;
  }
  return ranks;
}

async function logActivity(
  boardId: Types.ObjectId,
  actorUserId: string,
  action: BoardActivityAction,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  await boardActivityRepository.log({
    boardId,
    actorUserId: new Types.ObjectId(actorUserId),
    action,
    metadata,
  });
}

async function toListItemDto(board: IBoard, requestingUserId: string): Promise<BoardListItemDto> {
  const [owner, columnCount] = await Promise.all([
    userRepository.findById(board.ownerId),
    boardColumnRepository.countForBoard(board._id),
  ]);
  if (!owner) throw new ApiError(500, 'Board owner could not be resolved');
  return toBoardListItemDto(board, owner, requestingUserId, columnCount);
}

async function toFullDto(board: IBoard, requestingUserId: string): Promise<BoardDto> {
  const [owner, columns] = await Promise.all([
    userRepository.findById(board.ownerId),
    boardColumnRepository.listForBoard(board._id, true),
  ]);
  if (!owner) throw new ApiError(500, 'Board owner could not be resolved');

  const columnDtos = await Promise.all(
    columns.map(async (column) => {
      const issueCount = await boardIssuePositionRepository.countForColumn(board._id, column._id);
      return toBoardColumnDto(column, issueCount);
    }),
  );

  return toBoardDto(board, owner, requestingUserId, columnDtos);
}

export const boardService = {
  /**
   * Auto-provisions one column per the project's EXISTING `ProjectStatus`
   * rows (ordered by `ProjectStatus.order`) instead of a separate
   * hardcoded "default columns" list — every project already has a
   * Todo/In Progress/Done-shaped workflow from Phase 4 (customizable per
   * project), so the board's initial layout simply mirrors it. See
   * docs/phase-6-boards.md for the full reasoning.
   */
  async create(userId: string, input: CreateBoardInput): Promise<BoardDto> {
    const project = await projectRepository.findById(input.projectId);
    if (!project) throw new ApiError(404, 'Project not found');

    const board = await boardRepository.create({
      workspaceId: project.workspaceId,
      projectId: project._id,
      name: input.name,
      description: input.description ?? '',
      icon: input.icon ?? '',
      color: input.color ?? undefined,
      type: input.type,
      visibility: input.visibility ?? (input.type === 'personal' ? 'private' : 'project'),
      ownerId: new Types.ObjectId(userId),
    });

    const statuses = await projectStatusRepository.listForProject(project._id);
    await Promise.all(
      statuses.map((status, index) =>
        boardColumnRepository.create({
          boardId: board._id,
          projectId: project._id,
          name: status.name,
          color: status.color,
          order: index,
          statusIds: [status._id],
          isDoneColumn: status.category === 'done',
        }),
      ),
    );

    await logActivity(board._id, userId, 'board.created', { name: board.name });
    emitToProject(project._id.toString(), 'board:created', { boardId: board._id.toString() });

    return toFullDto(board, userId);
  },

  async getById(boardId: string, userId: string): Promise<BoardDto> {
    const board = await requireBoard(boardId);
    return toFullDto(board, userId);
  },

  async list(
    userId: string,
    input: ListBoardsQuery,
  ): Promise<CursorPageDto<BoardListItemDto>> {
    const limit = resolveLimit(input.limit);
    const page = await boardRepository.list(
      { projectId: new Types.ObjectId(input.projectId), isArchived: input.archivedOnly ?? false },
      input.cursor,
      limit,
    );
    const items = await Promise.all(page.items.map((board) => toListItemDto(board, userId)));
    return { items, nextCursor: page.nextCursor };
  },

  async update(boardId: string, userId: string, input: UpdateBoardInput): Promise<BoardDto> {
    const updated = await boardRepository.updateById(boardId, input);
    if (!updated) throw new ApiError(404, 'Board not found');

    await logActivity(updated._id, userId, 'board.updated', { fields: Object.keys(input) });
    emitToProject(updated.projectId.toString(), 'board:updated', { boardId });
    // Phase 9: unified activity feed row.
    await collabNotificationsService.onBoardUpdated(
      updated.workspaceId,
      updated.projectId,
      userId,
      updated.name,
    );

    return toFullDto(updated, userId);
  },

  async archive(boardId: string, userId: string): Promise<void> {
    const board = await boardRepository.updateById(boardId, {
      isArchived: true,
      archivedAt: new Date(),
    });
    if (!board) throw new ApiError(404, 'Board not found');
    await logActivity(board._id, userId, 'board.archived');
    emitToProject(board.projectId.toString(), 'board:archived', { boardId });
  },

  async restore(boardId: string, userId: string): Promise<void> {
    const board = await boardRepository.updateById(boardId, { isArchived: false, archivedAt: null });
    if (!board) throw new ApiError(404, 'Board not found');
    await logActivity(board._id, userId, 'board.restored');
    emitToProject(board.projectId.toString(), 'board:restored', { boardId });
  },

  /**
   * Hard delete, cascading every child collection — same posture as
   * `issue.service.ts#remove`. Issues themselves are untouched; only their
   * placement ON THIS BOARD disappears. `sprintService.deleteAllForBoard`
   * was added in Phase 7 — a deleted (Scrum) board must not leave any of
   * its sprints, or their goals/retrospective/standups/velocity history,
   * behind; member issues fall back to the backlog exactly like a single
   * sprint deletion does.
   */
  async remove(boardId: string): Promise<void> {
    const board = await requireBoard(boardId);
    await Promise.all([
      boardColumnRepository.deleteAllForBoard(boardId),
      boardIssuePositionRepository.deleteAllForBoard(boardId),
      boardFilterRepository.deleteAllForBoard(boardId),
      boardActivityRepository.deleteAllForBoard(boardId),
      sprintService.deleteAllForBoard(boardId),
    ]);
    await boardRepository.deleteById(boardId);
    emitToProject(board.projectId.toString(), 'board:deleted', { boardId });
  },

  /**
   * Serves both "Duplicate" and "Clone" — copies the board's profile and
   * column STRUCTURE only (name/color/statusIds/wipLimit), never card
   * placements. A duplicated board starts as an empty template with the
   * same lanes, matching how a team typically reuses a board layout for
   * a new initiative without carrying over another board's live cards.
   */
  async duplicate(boardId: string, userId: string, input: DuplicateBoardInput): Promise<BoardDto> {
    const source = await requireBoard(boardId);
    const columns = await boardColumnRepository.listForBoard(source._id, false);

    const copy = await boardRepository.create({
      workspaceId: source.workspaceId,
      projectId: source.projectId,
      name: input.name ?? `${source.name} (Copy)`,
      description: source.description,
      icon: source.icon,
      color: source.color,
      type: source.type,
      visibility: source.visibility,
      ownerId: new Types.ObjectId(userId),
    });

    await Promise.all(
      columns.map((column) =>
        boardColumnRepository.create({
          boardId: copy._id,
          projectId: copy.projectId,
          name: column.name,
          color: column.color,
          icon: column.icon,
          order: column.order,
          wipLimit: column.wipLimit,
          statusIds: column.statusIds,
          isDoneColumn: column.isDoneColumn,
        }),
      ),
    );

    await logActivity(copy._id, userId, 'board.duplicated', { fromBoardId: boardId });
    emitToProject(copy.projectId.toString(), 'board:created', { boardId: copy._id.toString() });

    return toFullDto(copy, userId);
  },

  async toggleFavorite(boardId: string, userId: string): Promise<{ isFavorite: boolean }> {
    const board = await requireBoard(boardId);
    const userObjectId = new Types.ObjectId(userId);
    const alreadyFavorite = board.favoritedByUserIds.some((id) => id.equals(userObjectId));
    const updated = alreadyFavorite
      ? await boardRepository.removeFavorite(boardId, userObjectId)
      : await boardRepository.addFavorite(boardId, userObjectId);
    if (!updated) throw new ApiError(404, 'Board not found');
    return { isFavorite: !alreadyFavorite };
  },

  async togglePin(boardId: string, userId: string): Promise<{ isPinned: boolean }> {
    const board = await requireBoard(boardId);
    const userObjectId = new Types.ObjectId(userId);
    const alreadyPinned = board.pinnedByUserIds.some((id) => id.equals(userObjectId));
    const updated = alreadyPinned
      ? await boardRepository.removePin(boardId, userObjectId)
      : await boardRepository.addPin(boardId, userObjectId);
    if (!updated) throw new ApiError(404, 'Board not found');
    return { isPinned: !alreadyPinned };
  },

  /** The main Kanban fetch — board + columns, each hydrated with its cards. */
  async getBoardData(boardId: string, userId: string): Promise<BoardDataDto> {
    const board = await requireBoard(boardId);
    const columns = await boardColumnRepository.listForBoard(board._id, false);

    const positionsByColumn = await Promise.all(
      columns.map((column) => boardIssuePositionRepository.listForBucket(board._id, column._id)),
    );
    const allIssueIds = positionsByColumn.flat().map((position) => position.issueId.toString());
    const issues = await issueRepository.findManyByIds(allIssueIds);
    const [checklistProgress, assignees] = await Promise.all([
      issueChecklistRepository.aggregateProgressForIssues(allIssueIds),
      resolveAssignees(issues),
    ]);
    const issuesById = new Map(issues.map((issue) => [issue._id.toString(), issue]));

    const columnDtos: BoardColumnWithCardsDto[] = columns.map((column, index) => {
      const positions = positionsByColumn[index]!;
      const cards: BoardCardDto[] = positions
        .map((position) => {
          const issue = issuesById.get(position.issueId.toString());
          if (!issue || issue.isArchived) return null;
          const assignee = issue.assigneeId
            ? (assignees.get(issue.assigneeId.toString()) ?? null)
            : null;
          const progress = checklistProgress.get(issue._id.toString()) ?? { done: 0, total: 0 };
          return toBoardCardDto(
            issue,
            { columnId: column._id.toString(), rank: position.rank },
            assignee,
            progress,
          );
        })
        .filter((card): card is BoardCardDto => card !== null);
      return { ...toBoardColumnDto(column, cards.length), cards };
    });

    const boardDto = await toFullDto(board, userId);
    return { board: boardDto, columns: columnDtos };
  },

  async getDashboard(boardId: string): Promise<BoardStatisticsDto> {
    const board = await requireBoard(boardId);
    const columns = await boardColumnRepository.listForBoard(board._id, false);
    const doneColumnIds = new Set(
      columns.filter((column) => column.isDoneColumn).map((column) => column._id.toString()),
    );
    const positions = await boardIssuePositionRepository.listForBoard(board._id);
    const inColumnPositions = positions.filter((position) => position.columnId !== null);
    const issueIds = inColumnPositions.map((position) => position.issueId.toString());
    const issues = await issueRepository.findManyByIds(issueIds);
    const issuesById = new Map(issues.map((issue) => [issue._id.toString(), issue]));

    const statuses = await projectStatusRepository.listForProject(board.projectId);
    const blockedStatusIds = new Set(
      statuses.filter((status) => status.category === 'blocked').map((status) => status._id.toString()),
    );

    let completed = 0;
    let blocked = 0;
    let active = 0;
    let leadTimeTotalHours = 0;
    let cycleTimeTotalHours = 0;
    let completedWithTiming = 0;
    let completedInWindow = 0;
    const windowStart = new Date(Date.now() - AVERAGE_COMPLETION_WINDOW_DAYS * 24 * 60 * 60 * 1000);

    for (const position of inColumnPositions) {
      const issue = issuesById.get(position.issueId.toString());
      if (!issue) continue;
      const columnId = position.columnId!.toString();

      if (doneColumnIds.has(columnId) || issue.completedAt) {
        completed += 1;
        if (issue.completedAt) {
          leadTimeTotalHours += (issue.completedAt.getTime() - issue.createdAt.getTime()) / 3_600_000;
          cycleTimeTotalHours +=
            (issue.completedAt.getTime() - position.createdAt.getTime()) / 3_600_000;
          completedWithTiming += 1;
          if (issue.completedAt >= windowStart) completedInWindow += 1;
        }
      } else if (blockedStatusIds.has(issue.statusId.toString())) {
        blocked += 1;
      } else {
        active += 1;
      }
    }

    const recentActivity = await boardActivityRepository.listRecentForBoard(
      board._id,
      DASHBOARD_RECENT_ACTIVITY_LIMIT,
    );

    return {
      activeIssues: active,
      completed,
      blocked,
      leadTimeHours: completedWithTiming > 0 ? leadTimeTotalHours / completedWithTiming : null,
      cycleTimeHours: completedWithTiming > 0 ? cycleTimeTotalHours / completedWithTiming : null,
      averageCompletionPerDay: completedInWindow / AVERAGE_COMPLETION_WINDOW_DAYS,
      recentActivity: recentActivity.map(toBoardActivityDto),
    };
  },

  // ── Columns ──────────────────────────────────────────────────────────

  async createColumn(boardId: string, userId: string, input: CreateColumnInput): Promise<BoardColumnDto> {
    const board = await requireBoard(boardId);
    const existingCount = await boardColumnRepository.countForBoard(boardId);

    const column = await boardColumnRepository.create({
      boardId: board._id,
      projectId: board.projectId,
      name: input.name,
      color: input.color,
      icon: input.icon,
      order: existingCount,
      wipLimit: input.wipLimit ?? null,
      statusIds: input.statusIds.map((id) => new Types.ObjectId(id)),
      isDoneColumn: input.isDoneColumn ?? false,
    });

    await logActivity(board._id, userId, 'column.created', { name: column.name });
    emitToProject(board.projectId.toString(), 'board:column_created', {
      boardId,
      columnId: column._id.toString(),
    });

    return toBoardColumnDto(column, 0);
  },

  async updateColumn(
    columnId: string,
    userId: string,
    boardId: string,
    input: UpdateColumnInput,
  ): Promise<BoardColumnDto> {
    const existing = await boardColumnRepository.findById(columnId);
    if (!existing) throw new ApiError(404, 'Column not found');

    const update: Record<string, unknown> = { ...input };
    if (input.statusIds) update.statusIds = input.statusIds.map((id) => new Types.ObjectId(id));

    const updated = await boardColumnRepository.updateById(columnId, update);
    if (!updated) throw new ApiError(404, 'Column not found');

    if (input.wipLimit !== undefined && input.wipLimit !== existing.wipLimit) {
      await logActivity(updated.boardId, userId, 'wip_limit.changed', {
        columnName: updated.name,
        wipLimit: input.wipLimit,
      });
    } else {
      await logActivity(updated.boardId, userId, 'column.updated', { columnName: updated.name });
    }
    emitToProject(existing.projectId.toString(), 'board:column_updated', { boardId, columnId });

    const issueCount = await boardIssuePositionRepository.countForColumn(boardId, columnId);
    return toBoardColumnDto(updated, issueCount);
  },

  /** Cards in a deleted column fall back to the Backlog rather than being silently lost. */
  async deleteColumn(columnId: string, userId: string, boardId: string): Promise<void> {
    const column = await boardColumnRepository.findById(columnId);
    if (!column) throw new ApiError(404, 'Column not found');

    const positions = await boardIssuePositionRepository.listForBucket(boardId, columnId);
    const backlogPositions = await boardIssuePositionRepository.listForBucket(boardId, null);
    let prevRank = backlogPositions.length > 0 ? backlogPositions[backlogPositions.length - 1]!.rank : null;
    for (const position of positions) {
      const rank = rankBetween(prevRank, null);
      await boardIssuePositionRepository.upsert(boardId, position.issueId, null, rank);
      prevRank = rank;
    }

    await boardColumnRepository.deleteById(columnId);
    await logActivity(column.boardId, userId, 'column.deleted', { name: column.name });
    emitToProject(column.projectId.toString(), 'board:column_deleted', { boardId, columnId });
  },

  async reorderColumns(boardId: string, userId: string, columnIds: string[]): Promise<void> {
    const board = await requireBoard(boardId);
    await boardColumnRepository.reorder(boardId, columnIds);
    await logActivity(board._id, userId, 'columns.reordered', {});
    emitToProject(board.projectId.toString(), 'board:columns_reordered', { boardId, columnIds });
  },

  // ── Drag & drop ──────────────────────────────────────────────────────

  /**
   * Shared by `PATCH /:id/move-issue`, `PATCH /:id/reorder-issues`, and
   * `POST /:id/backlog/move` — all three are the same operation (place N
   * issues into a bucket at a given position); a pure same-column reorder
   * is just this with `toColumnId` equal to the card's current column.
   * `issueIds` is always an array (length 1 for a single-card drag) so
   * multi-select drag needs no separate endpoint/logic — see
   * docs/phase-6-boards.md.
   */
  async moveIssues(boardId: string, userId: string, input: MoveIssuesInput): Promise<void> {
    const board = await requireBoard(boardId);

    let targetColumn: IBoardColumn | null = null;
    if (input.toColumnId) {
      targetColumn = await boardColumnRepository.findById(input.toColumnId);
      if (!targetColumn || targetColumn.boardId.toString() !== boardId) {
        throw new ApiError(422, 'Column does not belong to this board');
      }
    }

    const draggedIdSet = new Set(input.issueIds);
    const bucketPositions = (
      await boardIssuePositionRepository.listForBucket(boardId, input.toColumnId)
    ).filter((position) => !draggedIdSet.has(position.issueId.toString()));

    let insertIndex = bucketPositions.length;
    if (input.beforeIssueId) {
      const index = bucketPositions.findIndex(
        (position) => position.issueId.toString() === input.beforeIssueId,
      );
      if (index !== -1) insertIndex = index;
    }
    const prevRank = insertIndex > 0 ? bucketPositions[insertIndex - 1]!.rank : null;
    const nextRank = insertIndex < bucketPositions.length ? bucketPositions[insertIndex]!.rank : null;
    const ranks = generateSequentialRanks(prevRank, nextRank, input.issueIds.length);

    const issues = await issueRepository.findManyByIds(input.issueIds);
    const issuesById = new Map(issues.map((issue) => [issue._id.toString(), issue]));
    const movedKeys: string[] = [];

    await Promise.all(
      input.issueIds.map(async (issueId, index) => {
        const issue = issuesById.get(issueId);
        if (!issue) return;

        await boardIssuePositionRepository.upsert(boardId, issueId, input.toColumnId, ranks[index]!);
        movedKeys.push(issue.key);

        if (targetColumn && targetColumn.statusIds.length > 0) {
          const targetStatusId = targetColumn.statusIds[0]!.toString();
          if (issue.statusId.toString() !== targetStatusId) {
            const newStatus = await projectStatusRepository.findById(targetStatusId);
            const nowTerminal = !!newStatus && TERMINAL_STATUS_CATEGORIES.has(newStatus.category);
            await issueRepository.updateById(issueId, {
              statusId: new Types.ObjectId(targetStatusId),
              completedAt: nowTerminal ? new Date() : null,
            });
          }
        }
      }),
    );

    await logActivity(board._id, userId, 'issue.moved', {
      issueKeys: movedKeys,
      toColumnName: targetColumn?.name ?? 'Backlog',
    });
    emitToProject(board.projectId.toString(), 'board:issue_moved', {
      boardId,
      issueIds: input.issueIds,
      toColumnId: input.toColumnId,
    });
  },

  // ── Backlog ──────────────────────────────────────────────────────────

  async listBacklog(boardId: string, input: BacklogQuery): Promise<CursorPageDto<BoardCardDto>> {
    const board = await requireBoard(boardId);
    const limit = resolveLimit(input.limit);

    const inColumnIds = await boardIssuePositionRepository.listIssueIdsInColumns(boardId);
    const rankedPositions = await boardIssuePositionRepository.listForBucket(boardId, null);
    const rankedIssueIds = new Set(rankedPositions.map((position) => position.issueId.toString()));

    const excludeIds = [...inColumnIds, ...rankedIssueIds];
    const unrankedIssues = await issueRepository.listBacklogCandidates(
      board.projectId,
      excludeIds,
      input.search,
      BACKLOG_FETCH_LIMIT,
    );

    // Seed a persisted backlog rank for every never-touched issue — from then on it sorts stably instead of re-deriving its position on every fetch.
    let prevRank =
      rankedPositions.length > 0 ? rankedPositions[rankedPositions.length - 1]!.rank : null;
    const seededPositions: Array<{ issueId: Types.ObjectId; rank: string }> = [];
    for (const issue of unrankedIssues) {
      const rank = rankBetween(prevRank, null);
      await boardIssuePositionRepository.upsert(boardId, issue._id, null, rank);
      seededPositions.push({ issueId: issue._id, rank });
      prevRank = rank;
    }

    const combined = [
      ...rankedPositions.map((position) => ({ issueId: position.issueId, rank: position.rank })),
      ...seededPositions,
    ]
      .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0))
      .slice(0, limit);

    const issueIds = combined.map((position) => position.issueId.toString());
    const issues = await issueRepository.findManyByIds(issueIds);
    const [checklistProgress, assignees] = await Promise.all([
      issueChecklistRepository.aggregateProgressForIssues(issueIds),
      resolveAssignees(issues),
    ]);
    const issuesById = new Map(issues.map((issue) => [issue._id.toString(), issue]));

    const items = combined
      .map((position) => {
        const issue = issuesById.get(position.issueId.toString());
        if (!issue) return null;
        const assignee = issue.assigneeId ? (assignees.get(issue.assigneeId.toString()) ?? null) : null;
        const progress = checklistProgress.get(issue._id.toString()) ?? { done: 0, total: 0 };
        return toBoardCardDto(issue, { columnId: null, rank: position.rank }, assignee, progress);
      })
      .filter((card): card is BoardCardDto => card !== null);

    return { items, nextCursor: null };
  },

  // ── Saved filters ────────────────────────────────────────────────────

  async listFilters(boardId: string, userId: string): Promise<BoardFilterDto[]> {
    const rows = await boardFilterRepository.listForBoardAndUser(boardId, userId);
    return rows.map(toBoardFilterDto);
  },

  async createFilter(
    boardId: string,
    userId: string,
    input: CreateBoardFilterInput,
  ): Promise<BoardFilterDto> {
    const filter = await boardFilterRepository.create({
      boardId: new Types.ObjectId(boardId),
      userId: new Types.ObjectId(userId),
      name: input.name,
      criteria: input.criteria,
      isShared: input.isShared ?? false,
    });
    return toBoardFilterDto(filter);
  },

  async updateFilter(
    filterId: string,
    userId: string,
    input: UpdateBoardFilterInput,
  ): Promise<BoardFilterDto> {
    const existing = await boardFilterRepository.findById(filterId);
    if (!existing) throw new ApiError(404, 'Filter not found');
    if (existing.userId.toString() !== userId) {
      throw new ApiError(403, 'Only the filter owner can edit it');
    }
    const updated = await boardFilterRepository.updateById(filterId, input);
    if (!updated) throw new ApiError(404, 'Filter not found');
    return toBoardFilterDto(updated);
  },

  async deleteFilter(filterId: string, userId: string): Promise<void> {
    const existing = await boardFilterRepository.findById(filterId);
    if (!existing) throw new ApiError(404, 'Filter not found');
    if (existing.userId.toString() !== userId) {
      throw new ApiError(403, 'Only the filter owner can delete it');
    }
    await boardFilterRepository.deleteById(filterId);
  },

  // ── Activity ─────────────────────────────────────────────────────────

  async getActivity(boardId: string, input: ActivityQuery): Promise<CursorPageDto<BoardActivityDto>> {
    const limit = resolveLimit(input.limit);
    const page = await boardActivityRepository.listForBoard(boardId, { cursor: input.cursor, limit });
    return { items: page.items.map(toBoardActivityDto), nextCursor: page.nextCursor };
  },
};

async function resolveAssignees(issues: IIssue[]): Promise<Map<string, IUser>> {
  const assigneeIds = [
    ...new Set(
      issues.filter((issue) => issue.assigneeId).map((issue) => issue.assigneeId!.toString()),
    ),
  ];
  const users = await userRepository.findManyByIds(assigneeIds);
  return new Map(users.map((user) => [user._id.toString(), user]));
}
