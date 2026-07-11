import { Types } from 'mongoose';

import { AUDITED_ISSUE_FIELDS } from '@/constants/issue.constants';
import type { ProjectRole } from '@/constants/projectRoles.constants';
import type {
  CursorPageDto,
  IssueDto,
  IssueListItemDto,
  IssueStatsDto,
} from '@/interfaces/issue.interface';
import type { IIssue } from '@/models/issue.model';
import type { IIssueHistoryChange } from '@/models/issueHistory.model';
import type { IUser } from '@/models/user.model';
import { boardIssuePositionRepository } from '@/repositories/boardIssuePosition.repository';
import { counterRepository } from '@/repositories/counter.repository';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueCommentRepository } from '@/repositories/issueComment.repository';
import { issueHistoryRepository } from '@/repositories/issueHistory.repository';
import { issueRelationRepository } from '@/repositories/issueRelation.repository';
import { issueRepository, type IssueSort } from '@/repositories/issue.repository';
import { issueTimeLogRepository } from '@/repositories/issueTimeLog.repository';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { projectLabelRepository } from '@/repositories/projectLabel.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectPriorityRepository } from '@/repositories/projectPriority.repository';
import { projectRepository } from '@/repositories/project.repository';
import { projectStatusRepository } from '@/repositories/projectStatus.repository';
import { favoriteRepository } from '@/repositories/favorite.repository';
import { pinnedItemRepository } from '@/repositories/pinnedItem.repository';
import { recentItemRepository } from '@/repositories/recentItem.repository';
import { releaseIssueRepository } from '@/repositories/releaseIssue.repository';
import { sprintIssueRepository } from '@/repositories/sprintIssue.repository';
import { userRepository } from '@/repositories/user.repository';
import { emailService } from '@/services/email.service';
import { storageService } from '@/services/storage.service';
import { emitToIssue, emitToProject } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toIssueDto, toIssueListItemDto } from '@/utils/issueMapper.util';
import type {
  ConvertIssueTypeInput,
  CreateIssueInput,
  DuplicateIssueInput,
  ListIssuesQuery,
  MergeIssueInput,
  MoveIssueInput,
  UpdateIssueInput,
} from '@/validators/issue.validators';

/** Fields that, once resolved to a `done`/`cancelled` status category, mark an issue complete. */
const TERMINAL_STATUS_CATEGORIES = new Set(['done', 'cancelled']);

async function resolveUserSummaries(issues: IIssue[]): Promise<Map<string, IUser>> {
  const ids = new Set<string>();
  issues.forEach((issue) => {
    ids.add(issue.reporterId.toString());
    if (issue.assigneeId) ids.add(issue.assigneeId.toString());
  });
  const users = await userRepository.findManyByIds([...ids]);
  return new Map(users.map((user) => [user._id.toString(), user]));
}

/** Loads the status/priority/label rows referenced by an input payload and confirms every one belongs to `projectId` — cross-project ids would silently corrupt another project's board once Boards (Phase 6) exist. */
async function assertReferencesBelongToProject(
  projectId: string,
  refs: {
    statusId?: string;
    priorityId?: string | null;
    labelIds?: string[];
    assigneeId?: string | null;
  },
): Promise<void> {
  if (refs.statusId) {
    const status = await projectStatusRepository.findById(refs.statusId);
    if (!status || status.projectId.toString() !== projectId) {
      throw new ApiError(422, 'Status does not belong to this project');
    }
  }
  if (refs.priorityId) {
    const priority = await projectPriorityRepository.findById(refs.priorityId);
    if (!priority || priority.projectId.toString() !== projectId) {
      throw new ApiError(422, 'Priority does not belong to this project');
    }
  }
  if (refs.labelIds && refs.labelIds.length > 0) {
    const labels = await Promise.all(
      refs.labelIds.map((id) => projectLabelRepository.findById(id)),
    );
    labels.forEach((label, index) => {
      if (!label || label.projectId.toString() !== projectId) {
        throw new ApiError(422, `Label ${refs.labelIds![index]} does not belong to this project`);
      }
    });
  }
  if (refs.assigneeId) {
    const membership = await projectMemberRepository.findByProjectAndUser(
      projectId,
      refs.assigneeId,
    );
    if (!membership || membership.status === 'suspended') {
      throw new ApiError(422, 'Assignee must be an active member of this project');
    }
  }
}

async function defaultStatusId(projectId: string): Promise<Types.ObjectId> {
  const statuses = await projectStatusRepository.listForProject(projectId);
  if (statuses.length === 0) {
    throw new ApiError(500, 'Project has no statuses configured');
  }
  return statuses[0]._id;
}

async function displayValueFor(field: string, value: unknown): Promise<string | null> {
  if (value === null || value === undefined) return null;

  switch (field) {
    case 'statusId': {
      const status = await projectStatusRepository.findById(value as string);
      return status?.name ?? null;
    }
    case 'priorityId': {
      const priority = await projectPriorityRepository.findById(value as string);
      return priority?.name ?? null;
    }
    case 'assigneeId':
    case 'reporterId': {
      const user = await userRepository.findById(value as string);
      return user ? `${user.firstName} ${user.lastName}` : null;
    }
    case 'epicId':
    case 'parentIssueId': {
      const issue = await issueRepository.findById(value as string);
      return issue?.key ?? null;
    }
    case 'projectId': {
      const project = await projectRepository.findById(value as string);
      return project?.name ?? null;
    }
    case 'labelIds': {
      const ids = value as string[];
      if (ids.length === 0) return 'None';
      const labels = await Promise.all(ids.map((id) => projectLabelRepository.findById(id)));
      return labels
        .filter(Boolean)
        .map((label) => label!.name)
        .join(', ');
    }
    case 'description':
      return '[rich text updated]';
    case 'startDate':
    case 'dueDate':
      return new Date(value as string).toLocaleDateString();
    default:
      return String(value);
  }
}

/** `description` is a large rich-text JSON blob — never diffed for equality, always treated as "changed" if the caller sent it, matching `displayValueFor`'s own `'[rich text updated]'` placeholder. */
function normalizeForCompare(field: string, value: unknown): string {
  if (field === 'description') return `__opaque_${Math.random()}`;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return [...value].map(String).sort().join(',');
  if (value === null || value === undefined) return '';
  return String(value);
}

interface ListIssuesInput extends ListIssuesQuery {
  cursor?: string;
  limit?: number;
}

export const issueService = {
  async create(userId: string, input: CreateIssueInput): Promise<IssueDto> {
    const project = await projectRepository.findById(input.projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    await assertReferencesBelongToProject(input.projectId, {
      statusId: input.statusId,
      priorityId: input.priorityId,
      labelIds: input.labelIds,
      assigneeId: input.assigneeId,
    });

    const statusId = input.statusId
      ? new Types.ObjectId(input.statusId)
      : await defaultStatusId(input.projectId);
    const sequenceNumber = await counterRepository.next(`issue:${input.projectId}`);
    const key = `${project.key}-${sequenceNumber}`;

    const issue = await issueRepository.create({
      workspaceId: project.workspaceId,
      projectId: project._id,
      key,
      sequenceNumber,
      title: input.title,
      description: input.description ?? null,
      descriptionText: input.descriptionText ?? '',
      type: input.type,
      statusId,
      priorityId: input.priorityId ? new Types.ObjectId(input.priorityId) : null,
      assigneeId: input.assigneeId ? new Types.ObjectId(input.assigneeId) : null,
      reporterId: new Types.ObjectId(userId),
      sprintId: input.sprintId ? new Types.ObjectId(input.sprintId) : null,
      epicId: input.epicId ? new Types.ObjectId(input.epicId) : null,
      parentIssueId: input.parentIssueId ? new Types.ObjectId(input.parentIssueId) : null,
      labelIds: (input.labelIds ?? []).map((id) => new Types.ObjectId(id)),
      storyPoints: input.storyPoints ?? null,
      originalEstimateMinutes: input.originalEstimateMinutes ?? null,
      remainingEstimateMinutes:
        input.remainingEstimateMinutes ?? input.originalEstimateMinutes ?? null,
      startDate: input.startDate ? new Date(input.startDate) : null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      environment: input.environment ?? '',
      version: input.version ?? '',
      fixVersion: input.fixVersion ?? '',
      severity: input.severity ?? null,
      reproducibility: input.reproducibility ?? null,
      customFields: input.customFields ?? {},
    });

    if (input.parentIssueId) {
      await issueRepository.incrementCounters(input.parentIssueId, { subtaskCount: 1 });
    }
    if (input.labelIds) {
      await Promise.all(
        input.labelIds.map((id) => projectLabelRepository.incrementUsageCount(id, 1)),
      );
    }

    await issueActivityRepository.log({
      issueId: issue._id,
      actorUserId: new Types.ObjectId(userId),
      action: 'issue.created',
      metadata: { key: issue.key, title: issue.title },
    });

    // Auto-watch: the reporter and (if different) the assignee both start watching their own issue.
    await issueWatcherRepository.create(issue._id, issue.reporterId).catch(() => undefined);
    if (issue.assigneeId && issue.assigneeId.toString() !== issue.reporterId.toString()) {
      await issueWatcherRepository.create(issue._id, issue.assigneeId).catch(() => undefined);
    }
    await issueRepository.incrementCounters(issue._id, {
      watcherCount: issue.assigneeId && !issue.assigneeId.equals(issue.reporterId) ? 2 : 1,
    });

    if (issue.assigneeId && !issue.assigneeId.equals(new Types.ObjectId(userId))) {
      const [assignee, actor] = await Promise.all([
        userRepository.findById(issue.assigneeId),
        userRepository.findById(userId),
      ]);
      if (assignee && actor) {
        await emailService
          .sendIssueAssignedEmail(
            assignee.email,
            `${actor.firstName} ${actor.lastName}`,
            issue.key,
            issue.title,
            project.workspaceId.toString(),
            project._id.toString(),
            issue._id.toString(),
          )
          .catch(() => undefined);
      }
    }

    emitToProject(project._id.toString(), 'issue:created', { issueId: issue._id.toString() });

    // Re-fetch: `issue` above predates the watcherCount increment — returning it directly would hand the caller a stale counter.
    const created = await issueRepository.findById(issue._id);
    const usersById = await resolveUserSummaries([created ?? issue]);
    return toIssueDto(created ?? issue, usersById, 0);
  },

  async getById(issueId: string): Promise<IssueDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }
    const [usersById, loggedMinutes] = await Promise.all([
      resolveUserSummaries([issue]),
      issueTimeLogRepository.sumMinutesForIssue(issueId),
    ]);
    return toIssueDto(issue, usersById, loggedMinutes);
  },

  /** `filter` resolves the spec's canned saved-views ("My Issues", "Overdue", ...) into concrete repository filter fields — see docs/phase-5-issues.md. */
  async listForWorkspace(
    userId: string,
    workspaceId: string,
    input: ListIssuesInput,
  ): Promise<CursorPageDto<IssueListItemDto>> {
    const limit = resolveLimit(input.limit);
    let sort: IssueSort = input.sort ?? 'recent_created';

    const filter: Parameters<typeof issueRepository.list>[0] = {
      workspaceId: new Types.ObjectId(workspaceId),
      isArchived: input.includeArchived ? undefined : false,
    };
    if (input.projectId) filter.projectId = new Types.ObjectId(input.projectId);
    if (input.assigneeId) filter.assigneeId = new Types.ObjectId(input.assigneeId);
    if (input.reporterId) filter.reporterId = new Types.ObjectId(input.reporterId);
    if (input.statusId) filter.statusId = new Types.ObjectId(input.statusId);
    if (input.priorityId) filter.priorityId = new Types.ObjectId(input.priorityId);
    if (input.labelId) filter.labelId = new Types.ObjectId(input.labelId);
    if (input.epicId) filter.epicId = new Types.ObjectId(input.epicId);
    if (input.sprintId) filter.sprintId = new Types.ObjectId(input.sprintId);
    if (input.parentIssueId) filter.parentIssueId = new Types.ObjectId(input.parentIssueId);
    if (input.type) filter.type = input.type;
    if (input.search) filter.search = input.search;

    switch (input.filter) {
      case 'my_issues': {
        // issueRepository.buildFilterQuery only supports a single assignee/reporter clause each,
        // so "my issues" (assignee OR reporter) is resolved as two parallel queries and merged —
        // simpler than teaching the repository an $or across two different fields for one caller.
        const [assigned, reported] = await Promise.all([
          issueService.listForWorkspace(userId, workspaceId, {
            ...input,
            filter: 'assigned_to_me',
          }),
          issueService.listForWorkspace(userId, workspaceId, {
            ...input,
            filter: 'reported_by_me',
          }),
        ]);
        const merged = new Map(
          [...assigned.items, ...reported.items].map((item) => [item.id, item]),
        );
        return { items: [...merged.values()], nextCursor: null };
      }
      case 'assigned_to_me':
        filter.assigneeId = new Types.ObjectId(userId);
        break;
      case 'reported_by_me':
        filter.reporterId = new Types.ObjectId(userId);
        break;
      case 'open':
        break; // handled via completedAt below
      case 'closed':
      case 'completed':
        break;
      case 'overdue':
        filter.overdue = true;
        break;
      case 'recently_updated':
        sort = 'recent_updated';
        break;
      default:
        break;
    }

    let extraMatchStatusIds: Types.ObjectId[] | undefined;
    let extraMatchPriorityIds: Types.ObjectId[] | undefined;
    const scopeProjectIds = input.projectId
      ? [new Types.ObjectId(input.projectId)]
      : (await projectMemberRepository.listForUserInWorkspace(userId, workspaceId)).map(
          (m) => m.projectId,
        );

    if (input.filter === 'blocked') {
      const statusLists = await Promise.all(
        scopeProjectIds.map((id) => projectStatusRepository.listForProject(id)),
      );
      extraMatchStatusIds = statusLists
        .flat()
        .filter((status) => status.category === 'blocked')
        .map((status) => status._id);
    }
    if (input.filter === 'high_priority') {
      const priorityLists = await Promise.all(
        scopeProjectIds.map((id) => projectPriorityRepository.listForProject(id)),
      );
      extraMatchPriorityIds = priorityLists
        .flat()
        .sort((a, b) => b.order - a.order)
        .slice(0, Math.max(1, Math.ceil(priorityLists.flat().length / 2)))
        .map((priority) => priority._id);
    }

    if (input.filter === 'open') {
      const page = await issueRepository.list(filter, input.cursor, limit + 50, sort);
      const openItems = page.items.filter((issue) => !issue.completedAt).slice(0, limit);
      return await this.hydrate({ items: openItems, nextCursor: null });
    }
    if (input.filter === 'closed' || input.filter === 'completed') {
      const page = await issueRepository.list(filter, input.cursor, limit + 50, sort);
      const closedItems = page.items.filter((issue) => !!issue.completedAt).slice(0, limit);
      return await this.hydrate({ items: closedItems, nextCursor: null });
    }
    if (extraMatchStatusIds) {
      const page = await issueRepository.list(filter, input.cursor, limit + 200, sort);
      const ids = new Set(extraMatchStatusIds.map(String));
      const items = page.items
        .filter((issue) => ids.has(issue.statusId.toString()))
        .slice(0, limit);
      return await this.hydrate({ items, nextCursor: null });
    }
    if (extraMatchPriorityIds) {
      const page = await issueRepository.list(filter, input.cursor, limit + 200, sort);
      const ids = new Set(extraMatchPriorityIds.map(String));
      const items = page.items
        .filter((issue) => issue.priorityId && ids.has(issue.priorityId.toString()))
        .slice(0, limit);
      return await this.hydrate({ items, nextCursor: null });
    }

    const page = await issueRepository.list(filter, input.cursor, limit, sort);
    return await this.hydrate(page);
  },

  async hydrate(page: {
    items: IIssue[];
    nextCursor: string | null;
  }): Promise<CursorPageDto<IssueListItemDto>> {
    const usersById = await resolveUserSummaries(page.items);
    return {
      items: page.items.map((issue) => toIssueListItemDto(issue, usersById)),
      nextCursor: page.nextCursor,
    };
  },

  async listSubtasks(parentIssueId: string): Promise<IssueListItemDto[]> {
    const rows = await issueRepository.listSubtasks(parentIssueId);
    const usersById = await resolveUserSummaries(rows);
    return rows.map((issue) => toIssueListItemDto(issue, usersById));
  },

  async listEpicChildren(epicId: string): Promise<IssueListItemDto[]> {
    const rows = await issueRepository.listEpicChildren(epicId);
    const usersById = await resolveUserSummaries(rows);
    return rows.map((issue) => toIssueListItemDto(issue, usersById));
  },

  async getStatsForProject(projectId: string): Promise<IssueStatsDto> {
    return issueRepository.getStatsForProject(projectId);
  },

  /**
   * `role` gates whether the caller may edit AT ALL (via `issue:edit`,
   * checked in the route middleware); this additionally narrows
   * `reporter`/`guest` to editing only issues THEY reported — Jira's
   * "reporters can manage their own issues" convention. `manager`/
   * `developer`/`qa`/`owner` may edit any issue in the project.
   */
  assertCanEditIssue(role: ProjectRole | null, reporterId: string, actorUserId: string): void {
    if (role === 'reporter' || role === 'guest' || role === null) {
      if (reporterId !== actorUserId) {
        throw new ApiError(403, 'You can only edit issues you reported');
      }
    }
  },

  async update(issueId: string, input: UpdateIssueInput, actorUserId: string): Promise<IssueDto> {
    const existing = await issueRepository.findById(issueId);
    if (!existing) {
      throw new ApiError(404, 'Issue not found');
    }
    const projectId = existing.projectId.toString();

    await assertReferencesBelongToProject(projectId, {
      statusId: input.statusId,
      priorityId: input.priorityId ?? undefined,
      labelIds: input.labelIds,
      assigneeId: input.assigneeId ?? undefined,
    });

    const update: Record<string, unknown> = { ...input };
    if (input.startDate !== undefined)
      update.startDate = input.startDate ? new Date(input.startDate) : null;
    if (input.dueDate !== undefined)
      update.dueDate = input.dueDate ? new Date(input.dueDate) : null;
    if (input.statusId !== undefined) update.statusId = new Types.ObjectId(input.statusId);
    if (input.priorityId !== undefined)
      update.priorityId = input.priorityId ? new Types.ObjectId(input.priorityId) : null;
    if (input.assigneeId !== undefined)
      update.assigneeId = input.assigneeId ? new Types.ObjectId(input.assigneeId) : null;
    if (input.epicId !== undefined)
      update.epicId = input.epicId ? new Types.ObjectId(input.epicId) : null;
    if (input.parentIssueId !== undefined)
      update.parentIssueId = input.parentIssueId ? new Types.ObjectId(input.parentIssueId) : null;
    if (input.sprintId !== undefined)
      update.sprintId = input.sprintId ? new Types.ObjectId(input.sprintId) : null;
    if (input.labelIds !== undefined)
      update.labelIds = input.labelIds.map((id) => new Types.ObjectId(id));

    if (input.statusId && input.statusId !== existing.statusId.toString()) {
      const newStatus = await projectStatusRepository.findById(input.statusId);
      const nowTerminal = !!newStatus && TERMINAL_STATUS_CATEGORIES.has(newStatus.category);
      update.completedAt = nowTerminal ? new Date() : null;
    }

    const updated = await issueRepository.updateById(issueId, update);
    if (!updated) {
      throw new ApiError(404, 'Issue not found');
    }

    // Label usage-count deltas — mirrors project.service.ts's philosophy of keeping denormalized counters accurate at the write site rather than recomputing on read.
    if (input.labelIds !== undefined) {
      const before = new Set(existing.labelIds.map(String));
      const after = new Set(input.labelIds);
      await Promise.all([
        ...[...after]
          .filter((id) => !before.has(id))
          .map((id) => projectLabelRepository.incrementUsageCount(id, 1)),
        ...[...before]
          .filter((id) => !after.has(id))
          .map((id) => projectLabelRepository.incrementUsageCount(id, -1)),
      ]);
    }

    const changedFields = AUDITED_ISSUE_FIELDS.filter(
      (field) =>
        field in input &&
        normalizeForCompare(field, (existing as unknown as Record<string, unknown>)[field]) !==
          normalizeForCompare(field, (input as Record<string, unknown>)[field]),
    );

    if (changedFields.length > 0) {
      const changes: IIssueHistoryChange[] = await Promise.all(
        changedFields.map(async (field) => {
          const oldValue = (existing as unknown as Record<string, unknown>)[field] ?? null;
          const newValue = (input as Record<string, unknown>)[field] ?? null;
          const [oldValueDisplay, newValueDisplay] = await Promise.all([
            displayValueFor(
              field,
              oldValue instanceof Types.ObjectId ? oldValue.toString() : oldValue,
            ),
            displayValueFor(field, newValue),
          ]);
          return { field, oldValue, newValue, oldValueDisplay, newValueDisplay };
        }),
      );

      await issueHistoryRepository.log({
        issueId: updated._id,
        actorUserId: new Types.ObjectId(actorUserId),
        changes,
      });
      await issueActivityRepository.log({
        issueId: updated._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'issue.updated',
        metadata: { fields: changedFields },
      });
    }

    if (
      input.assigneeId &&
      input.assigneeId !== existing.assigneeId?.toString() &&
      input.assigneeId !== actorUserId
    ) {
      const [assignee, actor] = await Promise.all([
        userRepository.findById(input.assigneeId),
        userRepository.findById(actorUserId),
      ]);
      if (assignee && actor) {
        await emailService
          .sendIssueAssignedEmail(
            assignee.email,
            `${actor.firstName} ${actor.lastName}`,
            updated.key,
            updated.title,
            updated.workspaceId.toString(),
            projectId,
            updated._id.toString(),
          )
          .catch(() => undefined);
      }
    }

    emitToIssue(issueId, 'issue:updated', { issueId, fields: changedFields });
    emitToProject(projectId, 'issue:updated', { issueId, fields: changedFields });

    const usersById = await resolveUserSummaries([updated]);
    const loggedMinutes = await issueTimeLogRepository.sumMinutesForIssue(issueId);
    return toIssueDto(updated, usersById, loggedMinutes);
  },

  async archive(issueId: string, actorUserId: string): Promise<void> {
    const issue = await issueRepository.updateById(issueId, {
      isArchived: true,
      archivedAt: new Date(),
    });
    if (!issue) throw new ApiError(404, 'Issue not found');
    await issueActivityRepository.log({
      issueId: issue._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'issue.archived',
      metadata: {},
    });
    emitToProject(issue.projectId.toString(), 'issue:archived', { issueId });
  },

  async restore(issueId: string, actorUserId: string): Promise<void> {
    const issue = await issueRepository.updateById(issueId, {
      isArchived: false,
      archivedAt: null,
    });
    if (!issue) throw new ApiError(404, 'Issue not found');
    await issueActivityRepository.log({
      issueId: issue._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'issue.restored',
      metadata: {},
    });
    emitToProject(issue.projectId.toString(), 'issue:restored', { issueId });
  },

  /**
   * Hard delete. Unlike Phase 4's project deletion (which keeps
   * `ProjectActivity` as a historical record after the project is gone),
   * every child collection here is cascade-deleted — there's no surviving
   * "issue page" an orphaned activity/history/comment row could ever be
   * displayed on once the issue itself is gone. See docs/phase-5-issues.md.
   * `boardIssuePositionRepository.deleteAllForIssue` was added in Phase 6 —
   * a deleted issue must not leave a dangling card on any board.
   * `sprintIssueRepository`/`releaseIssueRepository.deleteAllForIssue` were
   * added in Phase 7 for the same reason — a deleted issue must not leave
   * a dangling sprint-membership or release-attachment row either.
   * `favoriteRepository`/`pinnedItemRepository`/`recentItemRepository
   * .deleteAllForEntity` were added in Phase 8 for the same reason again —
   * an issue can be favorited/pinned/recently-viewed, and none of those
   * generic rows should survive the issue itself.
   */
  async remove(issueId: string): Promise<void> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    const attachments = await issueAttachmentRepository.listForIssue(issueId);
    await Promise.all(
      attachments.map((attachment) =>
        storageService.deleteIssueAttachment(attachment.storageKey).catch(() => undefined),
      ),
    );

    if (issue.parentIssueId) {
      await issueRepository.incrementCounters(issue.parentIssueId, { subtaskCount: -1 });
    }
    await Promise.all(
      issue.labelIds.map((id) => projectLabelRepository.incrementUsageCount(id, -1)),
    );

    await Promise.all([
      issueCommentRepository.deleteAllForIssue(issueId),
      issueAttachmentRepository.deleteAllForIssue(issueId),
      issueWatcherRepository.deleteAllForIssue(issueId),
      issueRelationRepository.deleteAllForIssue(issueId),
      issueChecklistRepository.deleteAllForIssue(issueId),
      issueTimeLogRepository.deleteAllForIssue(issueId),
      issueActivityRepository.deleteAllForIssue(issueId),
      issueHistoryRepository.deleteAllForIssue(issueId),
      boardIssuePositionRepository.deleteAllForIssue(issueId),
      sprintIssueRepository.deleteAllForIssue(issueId),
      releaseIssueRepository.deleteAllForIssue(issueId),
      favoriteRepository.deleteAllForEntity('issue', issueId),
      pinnedItemRepository.deleteAllForEntity('issue', issueId),
      recentItemRepository.deleteAllForEntity('issue', issueId),
    ]);
    await issueRepository.deleteById(issueId);

    emitToProject(issue.projectId.toString(), 'issue:deleted', { issueId });
  },

  /**
   * Serves both "Duplicate" and "Clone" from the spec's CRUD list (one
   * endpoint — see `duplicateIssueSchema`). Copies profile fields only:
   * NOT comments/attachments/watchers/history/checklists/time logs.
   * `cloneToProjectId`, when given, targets a different project — the
   * new issue's status/priority/labels reset to that project's defaults
   * exactly like a cross-project `move`, since Phase 4 statuses/
   * priorities/labels are project-scoped.
   */
  async duplicate(issueId: string, userId: string, input: DuplicateIssueInput): Promise<IssueDto> {
    const source = await issueRepository.findById(issueId);
    if (!source) {
      throw new ApiError(404, 'Issue not found');
    }

    const targetProjectId = input.cloneToProjectId ?? source.projectId.toString();
    const targetProject = await projectRepository.findById(targetProjectId);
    if (!targetProject) {
      throw new ApiError(404, 'Target project not found');
    }

    const crossProject = targetProjectId !== source.projectId.toString();
    const statusId = crossProject ? await defaultStatusId(targetProjectId) : source.statusId;
    const sequenceNumber = await counterRepository.next(`issue:${targetProjectId}`);
    const key = `${targetProject.key}-${sequenceNumber}`;

    const copy = await issueRepository.create({
      workspaceId: targetProject.workspaceId,
      projectId: targetProject._id,
      key,
      sequenceNumber,
      title: input.title ?? `${source.title} (Copy)`,
      description: source.description,
      descriptionText: source.descriptionText,
      type: source.type,
      statusId,
      priorityId: crossProject ? null : source.priorityId,
      assigneeId: null,
      reporterId: new Types.ObjectId(userId),
      sprintId: null,
      epicId: crossProject ? null : source.epicId,
      parentIssueId: null,
      labelIds: crossProject ? [] : source.labelIds,
      storyPoints: source.storyPoints,
      originalEstimateMinutes: source.originalEstimateMinutes,
      remainingEstimateMinutes: source.originalEstimateMinutes,
      environment: source.environment,
      version: source.version,
      fixVersion: source.fixVersion,
      severity: source.severity,
      reproducibility: source.reproducibility,
      customFields: source.customFields,
    });

    await issueWatcherRepository.create(copy._id, copy.reporterId).catch(() => undefined);
    await issueRepository.incrementCounters(copy._id, { watcherCount: 1 });
    if (!crossProject) {
      await Promise.all(
        copy.labelIds.map((id) => projectLabelRepository.incrementUsageCount(id, 1)),
      );
    }

    await issueActivityRepository.log({
      issueId: copy._id,
      actorUserId: new Types.ObjectId(userId),
      action: 'issue.created',
      metadata: { key: copy.key, duplicatedFrom: source.key },
    });

    emitToProject(targetProject._id.toString(), 'issue:created', { issueId: copy._id.toString() });

    // Re-fetch: `copy` predates the watcherCount increment above.
    const createdCopy = await issueRepository.findById(copy._id);
    const usersById = await resolveUserSummaries([createdCopy ?? copy]);
    return toIssueDto(createdCopy ?? copy, usersById, 0);
  },

  /**
   * Re-mints the issue key under the destination project's own counter
   * (see `issue.model.ts`) and resets project-scoped fields
   * (status/priority/labels) to the destination's own taxonomy — Phase
   * 4's statuses/priorities/labels don't carry across projects. The
   * caller is expected to re-triage (re-set status/priority/labels) after
   * moving; this phase doesn't implement automatic taxonomy mapping.
   */
  async move(issueId: string, actorUserId: string, input: MoveIssueInput): Promise<IssueDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }
    if (input.projectId === issue.projectId.toString()) {
      throw new ApiError(422, 'Issue is already in this project');
    }

    const targetProject = await projectRepository.findById(input.projectId);
    if (!targetProject) {
      throw new ApiError(404, 'Target project not found');
    }

    const oldKey = issue.key;
    const oldProjectId = issue.projectId.toString();
    const sequenceNumber = await counterRepository.next(`issue:${input.projectId}`);
    const key = `${targetProject.key}-${sequenceNumber}`;
    const statusId = await defaultStatusId(input.projectId);

    const updated = await issueRepository.updateById(issueId, {
      projectId: targetProject._id,
      workspaceId: targetProject.workspaceId,
      key,
      sequenceNumber,
      statusId,
      priorityId: null,
      labelIds: [],
      completedAt: null,
    });
    if (!updated) {
      throw new ApiError(404, 'Issue not found');
    }

    await Promise.all(
      issue.labelIds.map((id) => projectLabelRepository.incrementUsageCount(id, -1)),
    );

    await issueHistoryRepository.log({
      issueId: updated._id,
      actorUserId: new Types.ObjectId(actorUserId),
      changes: [
        {
          field: 'projectId',
          oldValue: oldProjectId,
          newValue: input.projectId,
          oldValueDisplay: oldKey,
          newValueDisplay: key,
        },
      ],
    });
    await issueActivityRepository.log({
      issueId: updated._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'issue.moved',
      metadata: { fromKey: oldKey, toKey: key },
    });

    emitToProject(oldProjectId, 'issue:deleted', { issueId });
    emitToProject(targetProject._id.toString(), 'issue:created', { issueId });

    const usersById = await resolveUserSummaries([updated]);
    const loggedMinutes = await issueTimeLogRepository.sumMinutesForIssue(issueId);
    return toIssueDto(updated, usersById, loggedMinutes);
  },

  async convertType(
    issueId: string,
    actorUserId: string,
    input: ConvertIssueTypeInput,
  ): Promise<IssueDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }
    if (input.type === 'subtask' && !issue.parentIssueId) {
      throw new ApiError(422, 'Set a parent issue before converting this to a Sub Task');
    }

    const updated = await issueRepository.updateById(issueId, { type: input.type });
    if (!updated) throw new ApiError(404, 'Issue not found');

    await issueActivityRepository.log({
      issueId: updated._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'issue.type_converted',
      metadata: { from: issue.type, to: input.type },
    });
    emitToIssue(issueId, 'issue:updated', { issueId, fields: ['type'] });

    const usersById = await resolveUserSummaries([updated]);
    const loggedMinutes = await issueTimeLogRepository.sumMinutesForIssue(issueId);
    return toIssueDto(updated, usersById, loggedMinutes);
  },

  /**
   * Re-parents comments/attachments/watchers onto `targetIssueId`, marks
   * the source `isMerged`/archived (it stays in the database, read-only,
   * for anyone with an old link). Relations are NOT migrated — a
   * documented simplification; see docs/phase-5-issues.md.
   */
  async merge(issueId: string, actorUserId: string, input: MergeIssueInput): Promise<IssueDto> {
    if (issueId === input.targetIssueId) {
      throw new ApiError(422, 'Cannot merge an issue into itself');
    }
    const [source, target] = await Promise.all([
      issueRepository.findById(issueId),
      issueRepository.findById(input.targetIssueId),
    ]);
    if (!source || !target) {
      throw new ApiError(404, 'Issue not found');
    }
    if (source.projectId.toString() !== target.projectId.toString()) {
      throw new ApiError(422, 'Issues can only be merged within the same project');
    }

    const [commentCount, attachmentCount] = await Promise.all([
      issueCommentRepository.countForIssue(issueId),
      issueAttachmentRepository.countForIssue(issueId),
    ]);

    await Promise.all([
      issueCommentRepository.reassignIssue(source._id, target._id),
      issueAttachmentRepository.reassignIssue(source._id, target._id),
    ]);
    await issueRepository.incrementCounters(target._id, {
      commentCount,
      attachmentCount,
    });

    const updatedSource = await issueRepository.updateById(issueId, {
      isMerged: true,
      mergedIntoIssueId: target._id,
      isArchived: true,
      archivedAt: new Date(),
    });
    if (!updatedSource) throw new ApiError(404, 'Issue not found');

    await Promise.all([
      issueActivityRepository.log({
        issueId: source._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'issue.merged',
        metadata: { intoKey: target.key },
      }),
      issueActivityRepository.log({
        issueId: target._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'issue.merge_received',
        metadata: { fromKey: source.key },
      }),
    ]);

    emitToProject(source.projectId.toString(), 'issue:merged', {
      issueId,
      targetIssueId: input.targetIssueId,
    });

    const usersById = await resolveUserSummaries([updatedSource]);
    return toIssueDto(updatedSource, usersById, 0);
  },
};
