import { Types } from 'mongoose';

import type { SprintActivityAction } from '@/constants/sprint.constants';
import type { BoardCardDto } from '@/interfaces/board.interface';
import type {
  BurndownDto,
  BurnupDto,
  SprintDashboardDto,
  SprintDto,
  SprintGoalDto,
  SprintPlanningDataDto,
  SprintRetrospectiveDto,
  SprintStandupDto,
  SprintVelocityDto,
  StandupSuggestionDto,
} from '@/interfaces/sprint.interface';
import type { IIssue } from '@/models/issue.model';
import type { ISprint } from '@/models/sprint.model';
import type { IUser } from '@/models/user.model';
import { boardIssuePositionRepository } from '@/repositories/boardIssuePosition.repository';
import { boardRepository } from '@/repositories/board.repository';
import { favoriteRepository } from '@/repositories/favorite.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { pinnedItemRepository } from '@/repositories/pinnedItem.repository';
import { projectStatusRepository } from '@/repositories/projectStatus.repository';
import { recentItemRepository } from '@/repositories/recentItem.repository';
import { sprintActivityRepository } from '@/repositories/sprintActivity.repository';
import { sprintGoalRepository } from '@/repositories/sprintGoal.repository';
import { sprintIssueRepository } from '@/repositories/sprintIssue.repository';
import { sprintRepository } from '@/repositories/sprint.repository';
import { sprintRetrospectiveRepository } from '@/repositories/sprintRetrospective.repository';
import { sprintStandupRepository } from '@/repositories/sprintStandup.repository';
import { sprintVelocityRepository } from '@/repositories/sprintVelocity.repository';
import { userRepository } from '@/repositories/user.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { emitToProject } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { toBoardCardDto } from '@/utils/boardMapper.util';
import {
  toBurndownDto,
  toBurnupDto,
  toSprintActivityDto,
  toSprintDto,
  toSprintGoalDto,
  toSprintRetrospectiveDto,
  toSprintStandupDto,
} from '@/utils/sprintMapper.util';
import type {
  CreateSprintGoalInput,
  CreateSprintInput,
  CreateRetrospectiveItemInput,
  DuplicateSprintInput,
  ListSprintsQuery,
  UpdateSprintGoalInput,
  UpdateSprintInput,
  UpsertStandupInput,
} from '@/validators/sprint.validators';

const DASHBOARD_RECENT_ACTIVITY_LIMIT = 15;
const VELOCITY_HISTORY_LIMIT = 10;
const VELOCITY_FORECAST_WINDOW = 3;
const UPCOMING_DEADLINE_WINDOW_DAYS = 3;

async function requireSprint(sprintId: string): Promise<ISprint> {
  const sprint = await sprintRepository.findById(sprintId);
  if (!sprint) throw new ApiError(404, 'Sprint not found');
  return sprint;
}

function truncateToDay(date: Date): Date {
  const truncated = new Date(date);
  truncated.setUTCHours(0, 0, 0, 0);
  return truncated;
}

function formatDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function logActivity(
  sprintId: Types.ObjectId,
  actorUserId: string,
  action: SprintActivityAction,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  await sprintActivityRepository.log({
    sprintId,
    actorUserId: new Types.ObjectId(actorUserId),
    action,
    metadata,
  });
}

async function resolveIssueCounts(
  sprintId: string,
): Promise<{ issueCount: number; totalStoryPoints: number; completedStoryPoints: number }> {
  const memberships = await sprintIssueRepository.listActiveForSprint(sprintId);
  const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
  let totalStoryPoints = 0;
  let completedStoryPoints = 0;
  for (const issue of issues) {
    const points = issue.storyPoints ?? 0;
    totalStoryPoints += points;
    if (issue.completedAt) completedStoryPoints += points;
  }
  return { issueCount: issues.length, totalStoryPoints, completedStoryPoints };
}

async function toDto(sprint: ISprint): Promise<SprintDto> {
  const [createdBy, counts] = await Promise.all([
    userRepository.findById(sprint.createdBy),
    resolveIssueCounts(sprint._id.toString()),
  ]);
  if (!createdBy) throw new ApiError(500, 'Sprint creator could not be resolved');
  return toSprintDto(sprint, createdBy, counts);
}

/** Resolves assignees for a set of issues in one bulk fetch — mirrors `board.service.ts`'s own private helper. */
async function resolveAssignees(issues: IIssue[]): Promise<Map<string, IUser>> {
  const assigneeIds = [
    ...new Set(issues.filter((i) => i.assigneeId).map((i) => i.assigneeId!.toString())),
  ];
  const users = await userRepository.findManyByIds(assigneeIds);
  return new Map(users.map((u) => [u._id.toString(), u]));
}

/**
 * Builds `BoardCardDto`s for a set of issues that live on `boardId`,
 * resolving each issue's actual Kanban placement (`BoardIssuePosition`)
 * where one exists — a sprint's issues are still ordinary cards on the
 * board, so Sprint Planning/Dashboard should render them identically to
 * the board itself rather than inventing a second card shape.
 */
async function toBoardCardDtos(boardId: Types.ObjectId, issues: IIssue[]): Promise<BoardCardDto[]> {
  if (issues.length === 0) return [];
  const [positions, checklistProgress, assignees] = await Promise.all([
    boardIssuePositionRepository.listForBoard(boardId),
    issueChecklistRepository.aggregateProgressForIssues(issues.map((i) => i._id.toString())),
    resolveAssignees(issues),
  ]);
  const positionsByIssue = new Map(positions.map((p) => [p.issueId.toString(), p]));

  return issues.map((issue) => {
    const position = positionsByIssue.get(issue._id.toString());
    const assignee = issue.assigneeId ? (assignees.get(issue.assigneeId.toString()) ?? null) : null;
    const progress = checklistProgress.get(issue._id.toString()) ?? { done: 0, total: 0 };
    return toBoardCardDto(
      issue,
      { columnId: position?.columnId ? position.columnId.toString() : null, rank: position?.rank ?? '' },
      assignee,
      progress,
    );
  });
}

export const sprintService = {
  // ── CRUD & lifecycle ─────────────────────────────────────────────────

  async create(userId: string, input: CreateSprintInput): Promise<SprintDto> {
    const board = await boardRepository.findById(input.boardId);
    if (!board) throw new ApiError(404, 'Board not found');

    const order = await sprintRepository.countForBoard(board._id);
    const sprint = await sprintRepository.create({
      workspaceId: board.workspaceId,
      projectId: board.projectId,
      boardId: board._id,
      name: input.name,
      goal: input.goal ?? '',
      description: input.description ?? '',
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
      storyPointCapacity: input.storyPointCapacity ?? null,
      workingDays: input.workingDays ?? null,
      order,
      createdBy: new Types.ObjectId(userId),
    });

    await logActivity(sprint._id, userId, 'sprint.created', { name: sprint.name });
    emitToProject(board.projectId.toString(), 'sprint:created', { sprintId: sprint._id.toString() });

    return toDto(sprint);
  },

  async getById(sprintId: string): Promise<SprintDto> {
    return toDto(await requireSprint(sprintId));
  },

  async list(boardId: string, input: ListSprintsQuery): Promise<SprintDto[]> {
    const sprints = await sprintRepository.listForBoard(boardId, {
      includeArchived: input.includeArchived,
      status: input.status,
    });
    return Promise.all(sprints.map(toDto));
  },

  async update(sprintId: string, userId: string, input: UpdateSprintInput): Promise<SprintDto> {
    const update: Record<string, unknown> = { ...input };
    if (input.startDate !== undefined) update.startDate = input.startDate ? new Date(input.startDate) : null;
    if (input.endDate !== undefined) update.endDate = input.endDate ? new Date(input.endDate) : null;

    const updated = await sprintRepository.updateById(sprintId, update);
    if (!updated) throw new ApiError(404, 'Sprint not found');

    await logActivity(updated._id, userId, 'sprint.updated', { fields: Object.keys(input) });
    emitToProject(updated.projectId.toString(), 'sprint:updated', { sprintId });

    return toDto(updated);
  },

  async archive(sprintId: string, userId: string): Promise<void> {
    const sprint = await sprintRepository.updateById(sprintId, {
      isArchived: true,
      archivedAt: new Date(),
    });
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    await logActivity(sprint._id, userId, 'sprint.archived');
    emitToProject(sprint.projectId.toString(), 'sprint:archived', { sprintId });
  },

  async restore(sprintId: string, userId: string): Promise<void> {
    const sprint = await sprintRepository.updateById(sprintId, { isArchived: false, archivedAt: null });
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    await logActivity(sprint._id, userId, 'sprint.restored');
    emitToProject(sprint.projectId.toString(), 'sprint:restored', { sprintId });
  },

  /**
   * Hard delete, cascading every child collection — same posture as
   * `board.service.ts#remove`. Member issues fall back to the backlog
   * (`sprintId: null`), never silently orphaned. `favoriteRepository`/
   * `pinnedItemRepository`/`recentItemRepository.deleteAllForEntity` were
   * added in Phase 8 — a sprint can be favorited/pinned/recently-viewed.
   */
  async remove(sprintId: string): Promise<void> {
    const sprint = await requireSprint(sprintId);
    const memberships = await sprintIssueRepository.listActiveForSprint(sprintId);
    await Promise.all(
      memberships.map((m) => issueRepository.updateById(m.issueId, { sprintId: null })),
    );
    await Promise.all([
      sprintIssueRepository.deleteAllForSprint(sprintId),
      sprintGoalRepository.deleteAllForSprint(sprintId),
      sprintRetrospectiveRepository.deleteAllForBoard([sprintId]),
      sprintStandupRepository.deleteAllForBoard([sprintId]),
      sprintActivityRepository.deleteAllForBoard([sprintId]),
      sprintVelocityRepository.deleteBySprintId(sprintId),
      favoriteRepository.deleteAllForEntity('sprint', sprintId),
      pinnedItemRepository.deleteAllForEntity('sprint', sprintId),
      recentItemRepository.deleteAllForEntity('sprint', sprintId),
    ]);
    await sprintRepository.deleteById(sprintId);
    emitToProject(sprint.projectId.toString(), 'sprint:deleted', { sprintId });
  },

  /**
   * Cascades a board deletion down to every sprint it owns — called from
   * `board.service.ts#remove`, the same minimal, necessary touch Phase 6
   * made to `issue.service.ts#remove` for `boardIssuePositionRepository`.
   * Member issues fall back to the backlog exactly like a single-sprint
   * `remove()` does.
   */
  async deleteAllForBoard(boardId: string): Promise<void> {
    const sprints = await sprintRepository.listForBoard(boardId, { includeArchived: true });
    if (sprints.length === 0) return;
    const sprintIds = sprints.map((s) => s._id.toString());

    const memberships = (
      await Promise.all(sprintIds.map((id) => sprintIssueRepository.listActiveForSprint(id)))
    ).flat();
    await Promise.all(
      memberships.map((m) => issueRepository.updateById(m.issueId, { sprintId: null })),
    );

    await Promise.all([
      ...sprintIds.map((id) => sprintIssueRepository.deleteAllForSprint(id)),
      ...sprintIds.map((id) => sprintGoalRepository.deleteAllForSprint(id)),
      ...sprintIds.map((id) => favoriteRepository.deleteAllForEntity('sprint', id)),
      ...sprintIds.map((id) => pinnedItemRepository.deleteAllForEntity('sprint', id)),
      ...sprintIds.map((id) => recentItemRepository.deleteAllForEntity('sprint', id)),
      sprintRetrospectiveRepository.deleteAllForBoard(sprintIds),
      sprintStandupRepository.deleteAllForBoard(sprintIds),
      sprintActivityRepository.deleteAllForBoard(sprintIds),
      sprintVelocityRepository.deleteAllForBoard(boardId),
    ]);
    await Promise.all(sprintIds.map((id) => sprintRepository.deleteById(id)));
  },

  /** Copies the sprint's profile + goals only, never its issue membership — matches `board.service.ts#duplicate`'s "structure, not live state" precedent. */
  async duplicate(sprintId: string, userId: string, input: DuplicateSprintInput): Promise<SprintDto> {
    const source = await requireSprint(sprintId);
    const goals = await sprintGoalRepository.listForSprint(sprintId);
    const order = await sprintRepository.countForBoard(source.boardId);

    const copy = await sprintRepository.create({
      workspaceId: source.workspaceId,
      projectId: source.projectId,
      boardId: source.boardId,
      name: input.name ?? `${source.name} (Copy)`,
      goal: source.goal,
      description: source.description,
      storyPointCapacity: source.storyPointCapacity,
      workingDays: source.workingDays,
      order,
      createdBy: new Types.ObjectId(userId),
    });

    await Promise.all(
      goals.map((goal) =>
        sprintGoalRepository.create({ sprintId: copy._id, text: goal.text, order: goal.order }),
      ),
    );

    await logActivity(copy._id, userId, 'sprint.duplicated', { fromSprintId: sprintId });
    emitToProject(copy.projectId.toString(), 'sprint:created', { sprintId: copy._id.toString() });

    return toDto(copy);
  },

  /** Requires `startDate`/`endDate` and enforces "one active sprint per board" at the application layer (backed by the model's own DB-level partial unique index). Stamps every committed issue's story-point snapshot — see `sprintIssue.model.ts`. */
  async start(sprintId: string, userId: string): Promise<SprintDto> {
    const sprint = await requireSprint(sprintId);
    if (sprint.status !== 'planning') throw new ApiError(422, 'Only a planning sprint can be started');
    if (!sprint.startDate || !sprint.endDate) {
      throw new ApiError(422, 'Sprint must have a start and end date before it can start');
    }

    const active = await sprintRepository.findActiveForBoard(sprint.boardId);
    if (active) throw new ApiError(409, 'This board already has an active sprint');

    const memberships = await sprintIssueRepository.listActiveForSprint(sprintId);
    const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
    const issuesById = new Map(issues.map((i) => [i._id.toString(), i]));
    await sprintIssueRepository.commitSnapshot(
      sprintId,
      memberships.map((m) => ({
        issueId: m.issueId,
        storyPoints: issuesById.get(m.issueId.toString())?.storyPoints ?? null,
      })),
    );

    const updated = await sprintRepository.updateById(sprintId, { status: 'active' });
    if (!updated) throw new ApiError(404, 'Sprint not found');

    await logActivity(updated._id, userId, 'sprint.started');
    emitToProject(updated.projectId.toString(), 'sprint:started', { sprintId });
    // Phase 9: project-member fan-out notification + unified activity feed row.
    await collabNotificationsService.onSprintTransition(updated, userId, 'started');

    return toDto(updated);
  },

  /**
   * Snapshots velocity (see `sprintVelocity.model.ts`) then returns any
   * incomplete issues to the backlog (`sprintId: null`) — matching Jira's
   * own default "move incomplete issues to backlog" behavior. This app has
   * no separate "move to next sprint" picker yet; an incomplete issue can
   * always be re-added to a new sprint from the Backlog afterward.
   */
  async complete(sprintId: string, userId: string): Promise<SprintDto> {
    const sprint = await requireSprint(sprintId);
    if (sprint.status !== 'active') throw new ApiError(422, 'Only an active sprint can be completed');

    const memberships = await sprintIssueRepository.listActiveForSprint(sprintId);
    const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));

    const committedPoints = memberships.reduce((sum, m) => sum + (m.storyPointsAtCommit ?? 0), 0);
    const completedIssues = issues.filter((i) => i.completedAt);
    const completedPoints = completedIssues.reduce((sum, i) => sum + (i.storyPoints ?? 0), 0);

    await sprintVelocityRepository.upsert({
      sprintId: sprint._id,
      projectId: sprint.projectId,
      boardId: sprint.boardId,
      committedPoints,
      completedPoints,
      committedIssueCount: memberships.length,
      completedIssueCount: completedIssues.length,
      completedAt: new Date(),
    });

    const incompleteIssues = issues.filter((i) => !i.completedAt);
    await Promise.all(
      incompleteIssues.map(async (issue) => {
        await issueRepository.updateById(issue._id, { sprintId: null });
        await sprintIssueRepository.markRemoved(sprintId, issue._id);
      }),
    );

    const updated = await sprintRepository.updateById(sprintId, {
      status: 'completed',
      completedAt: new Date(),
    });
    if (!updated) throw new ApiError(404, 'Sprint not found');

    await logActivity(updated._id, userId, 'sprint.completed', {
      completedIssueCount: completedIssues.length,
      incompleteIssueCount: incompleteIssues.length,
    });
    emitToProject(updated.projectId.toString(), 'sprint:completed', { sprintId });
    // Phase 9: project-member fan-out notification + unified activity feed row.
    await collabNotificationsService.onSprintTransition(updated, userId, 'completed');

    return toDto(updated);
  },

  /** Reopening does NOT restore issues moved out on completion (a documented simplification — same posture as `board.service.ts`'s column-delete-to-backlog not being auto-reversed by later actions). */
  async reopen(sprintId: string, userId: string): Promise<SprintDto> {
    const sprint = await requireSprint(sprintId);
    if (sprint.status !== 'completed') throw new ApiError(422, 'Only a completed sprint can be reopened');

    const updated = await sprintRepository.updateById(sprintId, {
      status: 'active',
      completedAt: null,
    });
    if (!updated) throw new ApiError(404, 'Sprint not found');

    await logActivity(updated._id, userId, 'sprint.reopened');
    emitToProject(updated.projectId.toString(), 'sprint:reopened', { sprintId });

    return toDto(updated);
  },

  async cancel(sprintId: string, userId: string): Promise<SprintDto> {
    const updated = await sprintRepository.updateById(sprintId, {
      status: 'cancelled',
      cancelledAt: new Date(),
    });
    if (!updated) throw new ApiError(404, 'Sprint not found');
    await logActivity(updated._id, userId, 'sprint.cancelled');
    emitToProject(updated.projectId.toString(), 'sprint:cancelled', { sprintId });
    return toDto(updated);
  },

  // ── Planning ─────────────────────────────────────────────────────────

  async getPlanningData(sprintId: string): Promise<SprintPlanningDataDto> {
    const sprint = await requireSprint(sprintId);
    const [sprintDto, memberships, inSprintIds] = await Promise.all([
      toDto(sprint),
      sprintIssueRepository.listActiveForSprint(sprintId),
      sprintIssueRepository.listIssueIdsForSprint(sprintId),
    ]);

    const sprintIssues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
    const backlogIssues = await issueRepository.list(
      { workspaceId: sprint.workspaceId, projectId: sprint.projectId, sprintId: undefined },
      undefined,
      300,
      'recent_created',
    );
    const eligibleBacklog = backlogIssues.items.filter(
      (issue) => !issue.sprintId && !inSprintIds.some((id) => id.toString() === issue._id.toString()),
    );

    const committedPoints = sprintIssues.reduce((sum, i) => sum + (i.storyPoints ?? 0), 0);

    const [backlogCards, sprintCards] = await Promise.all([
      toBoardCardDtos(sprint.boardId, eligibleBacklog),
      toBoardCardDtos(sprint.boardId, sprintIssues),
    ]);

    return {
      sprint: sprintDto,
      backlogIssues: backlogCards,
      sprintIssues: sprintCards,
      capacity: {
        storyPointCapacity: sprint.storyPointCapacity,
        committedPoints,
        issueCount: sprintIssues.length,
        isOverloaded: sprint.storyPointCapacity !== null && committedPoints > sprint.storyPointCapacity,
      },
    };
  },

  async addIssue(sprintId: string, userId: string, issueId: string): Promise<void> {
    const sprint = await requireSprint(sprintId);
    const issue = await issueRepository.findById(issueId);
    if (!issue) throw new ApiError(404, 'Issue not found');

    await sprintIssueRepository.addOrReactivate(sprintId, issueId, sprint.projectId);
    await issueRepository.updateById(issueId, { sprintId: sprint._id });

    await logActivity(sprint._id, userId, 'issue.added', { issueKey: issue.key });
    emitToProject(sprint.projectId.toString(), 'sprint:issue_added', { sprintId, issueId });
  },

  async removeIssue(sprintId: string, userId: string, issueId: string): Promise<void> {
    const sprint = await requireSprint(sprintId);
    const issue = await issueRepository.findById(issueId);

    await sprintIssueRepository.markRemoved(sprintId, issueId);
    await issueRepository.updateById(issueId, { sprintId: null });

    await logActivity(sprint._id, userId, 'issue.removed', { issueKey: issue?.key });
    emitToProject(sprint.projectId.toString(), 'sprint:issue_removed', { sprintId, issueId });
  },

  // ── Dashboard / analytics ────────────────────────────────────────────

  async getDashboard(sprintId: string): Promise<SprintDashboardDto> {
    const sprint = await requireSprint(sprintId);
    const [sprintDto, goals, memberships, statuses] = await Promise.all([
      toDto(sprint),
      sprintGoalRepository.listForSprint(sprintId),
      sprintIssueRepository.listActiveForSprint(sprintId),
      projectStatusRepository.listForProject(sprint.projectId),
    ]);

    const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
    const blockedStatusIds = new Set(
      statuses.filter((s) => s.category === 'blocked').map((s) => s._id.toString()),
    );

    const totalPoints = issues.reduce((sum, i) => sum + (i.storyPoints ?? 0), 0);
    const completedIssues = issues.filter((i) => i.completedAt);
    const completedPoints = completedIssues.reduce((sum, i) => sum + (i.storyPoints ?? 0), 0);
    const blockedIssues = issues.filter(
      (i) => !i.completedAt && blockedStatusIds.has(i.statusId.toString()),
    );
    const upcomingDeadlineCutoff = new Date(
      Date.now() + UPCOMING_DEADLINE_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    );
    const upcomingDeadlines = issues.filter(
      (i) => !i.completedAt && i.dueDate && i.dueDate <= upcomingDeadlineCutoff,
    );

    const committedPoints = memberships.reduce((sum, m) => sum + (m.storyPointsAtCommit ?? 0), 0);

    const [blockedCards, upcomingCards, velocity, recentActivity] = await Promise.all([
      toBoardCardDtos(sprint.boardId, blockedIssues),
      toBoardCardDtos(sprint.boardId, upcomingDeadlines),
      sprintService.getVelocity(sprintId),
      sprintActivityRepository.listRecentForSprint(sprintId, DASHBOARD_RECENT_ACTIVITY_LIMIT),
    ]);

    return {
      sprint: sprintDto,
      goals: goals.map(toSprintGoalDto),
      progress: {
        totalIssues: issues.length,
        completedIssues: completedIssues.length,
        remainingIssues: issues.length - completedIssues.length,
        totalPoints,
        completedPoints,
        remainingPoints: totalPoints - completedPoints,
        percentComplete: totalPoints > 0 ? Math.round((completedPoints / totalPoints) * 100) : 0,
      },
      blockedIssues: blockedCards,
      capacity: {
        storyPointCapacity: sprint.storyPointCapacity,
        committedPoints: sprint.status === 'planning' ? totalPoints : committedPoints || totalPoints,
        isOverloaded: sprint.storyPointCapacity !== null && totalPoints > sprint.storyPointCapacity,
      },
      velocity,
      recentActivity: recentActivity.map(toSprintActivityDto),
      upcomingDeadlines: upcomingCards,
    };
  },

  /**
   * Reconstructs remaining-points-per-day from `SprintIssue` (committed
   * scope) + `Issue.completedAt` (when each point was "burned"). No
   * separate day-by-day snapshot table is kept — this app derives the
   * whole curve on read, same trade-off `board.service.ts#getDashboard`
   * makes for cycle/lead time.
   */
  async getBurndown(sprintId: string): Promise<BurndownDto> {
    const sprint = await requireSprint(sprintId);
    if (!sprint.startDate || !sprint.endDate) {
      return toBurndownDto([], 0);
    }

    const memberships = await sprintIssueRepository.listAllForSprint(sprintId);
    const committed = memberships.filter((m) => m.committedAtStart);
    const issues = await issueRepository.findManyByIds(committed.map((m) => m.issueId));
    const issuesById = new Map(issues.map((i) => [i._id.toString(), i]));

    const totalCommittedPoints = committed.reduce((sum, m) => sum + (m.storyPointsAtCommit ?? 0), 0);

    const start = truncateToDay(sprint.startDate);
    const end = truncateToDay(sprint.endDate);
    const today = truncateToDay(new Date());
    const lastDay = today < end ? today : end;
    const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));

    const points: BurndownDto['points'] = [];
    for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86_400_000)) {
      const dayEnd = new Date(d.getTime() + 86_400_000);
      const elapsedDays = Math.round((d.getTime() - start.getTime()) / 86_400_000);
      const idealRemaining = Math.max(
        0,
        Math.round(totalCommittedPoints * (1 - elapsedDays / totalDays)),
      );

      let actualRemaining: number;
      if (d > lastDay) {
        actualRemaining = points.length > 0 ? points[points.length - 1]!.actualRemaining : totalCommittedPoints;
      } else {
        let burned = 0;
        for (const membership of committed) {
          const issue = issuesById.get(membership.issueId.toString());
          if (issue?.completedAt && issue.completedAt < dayEnd) {
            burned += membership.storyPointsAtCommit ?? 0;
          }
        }
        actualRemaining = totalCommittedPoints - burned;
      }

      points.push({ date: formatDay(d), idealRemaining, actualRemaining });
    }

    return toBurndownDto(points, totalCommittedPoints);
  },

  /** The complement of burndown — completed points climbing toward committed scope, plus a scope line that rises whenever an issue is added mid-sprint. */
  async getBurnup(sprintId: string): Promise<BurnupDto> {
    const sprint = await requireSprint(sprintId);
    if (!sprint.startDate || !sprint.endDate) {
      return toBurnupDto([]);
    }

    const memberships = await sprintIssueRepository.listAllForSprint(sprintId);
    const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
    const issuesById = new Map(issues.map((i) => [i._id.toString(), i]));
    const committed = memberships.filter((m) => m.committedAtStart);
    const totalCommittedPoints = committed.reduce((sum, m) => sum + (m.storyPointsAtCommit ?? 0), 0);

    const start = truncateToDay(sprint.startDate);
    const end = truncateToDay(sprint.endDate);
    const today = truncateToDay(new Date());
    const lastDay = today < end ? today : end;
    const totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));

    const points: BurnupDto['points'] = [];
    for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86_400_000)) {
      const dayEnd = new Date(d.getTime() + 86_400_000);
      const elapsedDays = Math.round((d.getTime() - start.getTime()) / 86_400_000);
      const idealCompletedPoints = Math.min(
        totalCommittedPoints,
        Math.round(totalCommittedPoints * (elapsedDays / totalDays)),
      );

      let scopePoints = 0;
      let completedPoints = 0;
      const referenceDay = d > lastDay ? lastDay : d;
      const referenceDayEnd = new Date(referenceDay.getTime() + 86_400_000);
      for (const membership of memberships) {
        if (membership.addedAt >= referenceDayEnd) continue;
        const issue = issuesById.get(membership.issueId.toString());
        const memberPoints = membership.storyPointsAtCommit ?? issue?.storyPoints ?? 0;
        scopePoints += memberPoints;
        if (issue?.completedAt && issue.completedAt < (d > lastDay ? dayEnd : referenceDayEnd)) {
          completedPoints += memberPoints;
        }
      }

      points.push({ date: formatDay(d), completedPoints, scopePoints, idealCompletedPoints });
    }

    return toBurnupDto(points);
  },

  async getVelocity(sprintId: string): Promise<SprintVelocityDto> {
    const sprint = await requireSprint(sprintId);
    const history = await sprintVelocityRepository.listForBoard(sprint.boardId, VELOCITY_HISTORY_LIMIT);
    const sprintNames = await sprintRepository.listForBoard(sprint.boardId, { includeArchived: true });
    const namesById = new Map(sprintNames.map((s) => [s._id.toString(), s.name]));

    const historyEntries = history.map((v) => ({
      sprintId: v.sprintId.toString(),
      sprintName: namesById.get(v.sprintId.toString()) ?? 'Unknown sprint',
      committedPoints: v.committedPoints,
      completedPoints: v.completedPoints,
      completedAt: v.completedAt.toISOString(),
    }));

    const forecastSet = historyEntries.slice(0, VELOCITY_FORECAST_WINDOW);
    const averageVelocity =
      historyEntries.length > 0
        ? historyEntries.reduce((sum, e) => sum + e.completedPoints, 0) / historyEntries.length
        : 0;
    const forecastVelocity =
      forecastSet.length > 0
        ? forecastSet.reduce((sum, e) => sum + e.completedPoints, 0) / forecastSet.length
        : 0;

    let currentSprint: SprintVelocityDto['currentSprint'] = null;
    if (sprint.status === 'active' || sprint.status === 'planning') {
      const memberships = await sprintIssueRepository.listActiveForSprint(sprintId);
      const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
      currentSprint = {
        committedPoints: memberships.reduce((sum, m) => sum + (m.storyPointsAtCommit ?? 0), 0) ||
          issues.reduce((sum, i) => sum + (i.storyPoints ?? 0), 0),
        completedPointsSoFar: issues
          .filter((i) => i.completedAt)
          .reduce((sum, i) => sum + (i.storyPoints ?? 0), 0),
      };
    }

    return {
      currentSprint,
      history: historyEntries,
      averageVelocity: Math.round(averageVelocity * 10) / 10,
      forecastVelocity: Math.round(forecastVelocity * 10) / 10,
    };
  },

  async getActivity(sprintId: string, limit: number) {
    const rows = await sprintActivityRepository.listRecentForSprint(sprintId, limit);
    return rows.map(toSprintActivityDto);
  },

  // ── Goals ────────────────────────────────────────────────────────────

  async listGoals(sprintId: string): Promise<SprintGoalDto[]> {
    const goals = await sprintGoalRepository.listForSprint(sprintId);
    return goals.map(toSprintGoalDto);
  },

  async createGoal(
    sprintId: string,
    userId: string,
    input: CreateSprintGoalInput,
  ): Promise<SprintGoalDto> {
    const sprint = await requireSprint(sprintId);
    const order = await sprintGoalRepository.countForSprint(sprintId);
    const goal = await sprintGoalRepository.create({ sprintId: sprint._id, text: input.text, order });
    await logActivity(sprint._id, userId, 'goal.added', { text: goal.text });
    emitToProject(sprint.projectId.toString(), 'sprint:goal_added', { sprintId, goalId: goal._id.toString() });
    return toSprintGoalDto(goal);
  },

  async updateGoal(goalId: string, userId: string, input: UpdateSprintGoalInput): Promise<SprintGoalDto> {
    const updated = await sprintGoalRepository.updateById(goalId, input);
    if (!updated) throw new ApiError(404, 'Goal not found');
    const sprint = await requireSprint(updated.sprintId.toString());
    await logActivity(sprint._id, userId, 'goal.updated', { goalId });
    emitToProject(sprint.projectId.toString(), 'sprint:goal_updated', {
      sprintId: sprint._id.toString(),
      goalId,
    });
    return toSprintGoalDto(updated);
  },

  async deleteGoal(goalId: string, userId: string): Promise<void> {
    const goal = await sprintGoalRepository.findById(goalId);
    if (!goal) throw new ApiError(404, 'Goal not found');
    const sprint = await requireSprint(goal.sprintId.toString());
    await sprintGoalRepository.deleteById(goalId);
    await logActivity(sprint._id, userId, 'goal.removed', { text: goal.text });
    emitToProject(sprint.projectId.toString(), 'sprint:goal_removed', {
      sprintId: sprint._id.toString(),
      goalId,
    });
  },

  // ── Retrospective ────────────────────────────────────────────────────

  async getOrCreateRetrospective(
    sprintId: string,
    userId: string,
    requestingUserId: string,
  ): Promise<SprintRetrospectiveDto> {
    const sprint = await requireSprint(sprintId);
    let retro = await sprintRetrospectiveRepository.findBySprintId(sprintId);
    if (!retro) {
      retro = await sprintRetrospectiveRepository.create({
        sprintId: sprint._id,
        projectId: sprint.projectId,
        createdBy: new Types.ObjectId(userId),
      });
    }
    return hydrateRetrospective(retro, requestingUserId);
  },

  async setRetrospectiveAnonymous(
    sprintId: string,
    requestingUserId: string,
    isAnonymous: boolean,
  ): Promise<SprintRetrospectiveDto> {
    const existing = await sprintRetrospectiveRepository.findBySprintId(sprintId);
    const retro = existing
      ? await sprintRetrospectiveRepository.setAnonymous(sprintId, isAnonymous)
      : await sprintRetrospectiveRepository.create({
          sprintId: new Types.ObjectId(sprintId),
          projectId: (await requireSprint(sprintId)).projectId,
          isAnonymous,
          createdBy: new Types.ObjectId(requestingUserId),
        });
    if (!retro) throw new ApiError(404, 'Retrospective not found');
    return hydrateRetrospective(retro, requestingUserId);
  },

  async addRetrospectiveItem(
    sprintId: string,
    userId: string,
    input: CreateRetrospectiveItemInput,
  ): Promise<SprintRetrospectiveDto> {
    const sprint = await requireSprint(sprintId);
    const existing = await sprintRetrospectiveRepository.findBySprintId(sprintId);
    if (!existing) {
      await sprintRetrospectiveRepository.create({
        sprintId: sprint._id,
        projectId: sprint.projectId,
        createdBy: new Types.ObjectId(userId),
      });
    }
    const updated = await sprintRetrospectiveRepository.addItem(sprintId, {
      category: input.category,
      text: input.text,
      authorId: new Types.ObjectId(userId),
    });
    if (!updated) throw new ApiError(404, 'Retrospective not found');
    emitToProject(sprint.projectId.toString(), 'sprint:retro_item_added', { sprintId });
    return hydrateRetrospective(updated, userId);
  },

  async removeRetrospectiveItem(
    sprintId: string,
    itemId: string,
    requestingUserId: string,
  ): Promise<SprintRetrospectiveDto> {
    const updated = await sprintRetrospectiveRepository.removeItem(sprintId, itemId);
    if (!updated) throw new ApiError(404, 'Retrospective not found');
    return hydrateRetrospective(updated, requestingUserId);
  },

  async setRetrospectiveItemActionDone(
    sprintId: string,
    itemId: string,
    requestingUserId: string,
    isActionDone: boolean,
  ): Promise<SprintRetrospectiveDto> {
    const updated = await sprintRetrospectiveRepository.setItemActionDone(sprintId, itemId, isActionDone);
    if (!updated) throw new ApiError(404, 'Retrospective not found');
    return hydrateRetrospective(updated, requestingUserId);
  },

  async toggleRetrospectiveVote(
    sprintId: string,
    itemId: string,
    requestingUserId: string,
  ): Promise<SprintRetrospectiveDto> {
    const existing = await sprintRetrospectiveRepository.findBySprintId(sprintId);
    if (!existing) throw new ApiError(404, 'Retrospective not found');
    const item = existing.items.find((i) => i._id.toString() === itemId);
    if (!item) throw new ApiError(404, 'Retrospective item not found');
    const hasVoted = item.voterIds.some((id) => id.toString() === requestingUserId);

    const updated = await sprintRetrospectiveRepository.toggleVote(
      sprintId,
      itemId,
      new Types.ObjectId(requestingUserId),
      hasVoted,
    );
    if (!updated) throw new ApiError(404, 'Retrospective not found');
    return hydrateRetrospective(updated, requestingUserId);
  },

  // ── Standups ─────────────────────────────────────────────────────────

  async upsertStandup(
    sprintId: string,
    userId: string,
    input: UpsertStandupInput,
  ): Promise<SprintStandupDto> {
    const sprint = await requireSprint(sprintId);
    const date = truncateToDay(input.date ? new Date(input.date) : new Date());
    const standup = await sprintStandupRepository.upsert(sprintId, userId, date, {
      sprintId: sprint._id,
      projectId: sprint.projectId,
      userId: new Types.ObjectId(userId),
      date,
      yesterday: input.yesterday,
      today: input.today,
      blockers: input.blockers,
    });

    const user = await userRepository.findById(userId);
    if (!user) throw new ApiError(500, 'Standup author could not be resolved');
    emitToProject(sprint.projectId.toString(), 'sprint:standup_submitted', { sprintId, userId });
    return toSprintStandupDto(standup, user);
  },

  async listStandups(sprintId: string, date?: string): Promise<SprintStandupDto[]> {
    const standups = date
      ? await sprintStandupRepository.listForSprint(sprintId).then((rows) =>
          rows.filter((row) => formatDay(row.date) === date),
        )
      : await sprintStandupRepository.listForSprint(sprintId);

    const users = await userRepository.findManyByIds(standups.map((s) => s.userId.toString()));
    const usersById = new Map(users.map((u) => [u._id.toString(), u]));

    return standups
      .map((standup) => {
        const user = usersById.get(standup.userId.toString());
        return user ? toSprintStandupDto(standup, user) : null;
      })
      .filter((dto): dto is SprintStandupDto => dto !== null);
  },

  /**
   * A REAL, computed draft derived from the user's own recent issue
   * activity in this sprint — never a fabricated/AI-generated summary.
   * "Yesterday" = issues assigned to them that were completed since their
   * last standup entry; "Today" = issues currently assigned to them and
   * still open. The user can edit or discard this draft freely.
   */
  async suggestStandup(sprintId: string, userId: string): Promise<StandupSuggestionDto> {
    const memberships = await sprintIssueRepository.listActiveForSprint(sprintId);
    const issues = await issueRepository.findManyByIds(memberships.map((m) => m.issueId));
    const mine = issues.filter((i) => i.assigneeId?.toString() === userId);

    const previousEntries = await sprintStandupRepository.listForUser(sprintId, userId, 1);
    const since = previousEntries[0]?.date ?? null;

    const completedSince = mine.filter(
      (i) => i.completedAt && (!since || i.completedAt > since),
    );
    const stillOpen = mine.filter((i) => !i.completedAt);

    return {
      yesterday:
        completedSince.length > 0
          ? `Completed: ${completedSince.map((i) => i.key).join(', ')}`
          : '',
      today: stillOpen.length > 0 ? `Working on: ${stillOpen.map((i) => i.key).join(', ')}` : '',
    };
  },
};

async function hydrateRetrospective(
  retro: Awaited<ReturnType<typeof sprintRetrospectiveRepository.findBySprintId>>,
  requestingUserId: string,
): Promise<SprintRetrospectiveDto> {
  if (!retro) throw new ApiError(404, 'Retrospective not found');
  const authorIds = [
    ...new Set(retro.items.filter((i) => i.authorId).map((i) => i.authorId!.toString())),
  ];
  const authors = await userRepository.findManyByIds(authorIds);
  const authorsById = new Map(authors.map((u) => [u._id.toString(), u]));
  return toSprintRetrospectiveDto(retro, authorsById, requestingUserId);
}
