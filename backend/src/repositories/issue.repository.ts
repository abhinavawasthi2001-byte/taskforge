import { Types, type PipelineStage, type UpdateQuery } from 'mongoose';

import { IssueModel, type IIssue } from '@/models/issue.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export type IssueSort =
  'recent_created' | 'recent_updated' | 'due_date' | 'priority' | 'status' | 'story_points';

/** Bounded window for every sort mode except the default — same trade-off Phase 4 documented for non-`recent_created` project sorts. */
const BOUNDED_SORT_FETCH_LIMIT = 200;

export interface ListIssuesFilter {
  workspaceId: Types.ObjectId;
  projectId?: Types.ObjectId;
  assigneeId?: Types.ObjectId;
  reporterId?: Types.ObjectId;
  statusId?: Types.ObjectId;
  priorityId?: Types.ObjectId;
  labelId?: Types.ObjectId;
  epicId?: Types.ObjectId;
  sprintId?: Types.ObjectId;
  parentIssueId?: Types.ObjectId | null;
  type?: string;
  isArchived?: boolean;
  overdue?: boolean;
  search?: string;
}

export interface IssueStats {
  total: number;
  open: number;
  completed: number;
  overdue: number;
  blocked: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFilterQuery(filter: ListIssuesFilter): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = [
    { workspaceId: filter.workspaceId },
    { isArchived: filter.isArchived ?? false },
  ];

  if (filter.projectId) clauses.push({ projectId: filter.projectId });
  if (filter.assigneeId) clauses.push({ assigneeId: filter.assigneeId });
  if (filter.reporterId) clauses.push({ reporterId: filter.reporterId });
  if (filter.statusId) clauses.push({ statusId: filter.statusId });
  if (filter.priorityId) clauses.push({ priorityId: filter.priorityId });
  if (filter.labelId) clauses.push({ labelIds: filter.labelId });
  if (filter.epicId) clauses.push({ epicId: filter.epicId });
  if (filter.sprintId) clauses.push({ sprintId: filter.sprintId });
  if (filter.parentIssueId !== undefined) clauses.push({ parentIssueId: filter.parentIssueId });
  if (filter.type) clauses.push({ type: filter.type });
  if (filter.overdue) {
    clauses.push({ dueDate: { $lt: new Date() }, completedAt: null });
  }
  if (filter.search) {
    const regex = new RegExp(escapeRegex(filter.search.trim()), 'i');
    clauses.push({ $or: [{ key: regex }, { title: regex }, { descriptionText: regex }] });
  }

  return clauses.length === 1 ? clauses[0] : { $and: clauses };
}

function spreadCursorMatch(
  query: Record<string, unknown>,
  cursor: string | undefined,
): Record<string, unknown> {
  const cursorMatch = buildCursorMatch(cursor);
  if (Object.keys(cursorMatch).length === 0) return {};
  if ('$and' in query) return { $and: [...(query.$and as unknown[]), cursorMatch] };
  return cursorMatch;
}

export const issueRepository = {
  create(data: Partial<IIssue>): Promise<IIssue> {
    return IssueModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssue | null> {
    return IssueModel.findById(id).exec();
  },

  findByProjectAndKey(projectId: Types.ObjectId | string, key: string): Promise<IIssue | null> {
    return IssueModel.findOne({ projectId, key: key.toUpperCase() }).exec();
  },

  /** Added in Phase 6 — a Kanban column/card fetch resolves cards from `BoardIssuePosition` rows (which only carry `issueId`), then bulk-loads the actual Issue docs in one query. */
  findManyByIds(ids: (Types.ObjectId | string)[]): Promise<IIssue[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return IssueModel.find({ _id: { $in: ids } }).exec();
  },

  /**
   * Added in Phase 6 for the Backlog page — every non-archived project
   * issue NOT already excluded (issues already placed in a board column,
   * or already given an explicit backlog rank once before — see
   * `board.service.ts#listBacklog`). Bounded (no cursor), same trade-off
   * this file already makes for the `priority`/`status` sort modes above.
   */
  listBacklogCandidates(
    projectId: Types.ObjectId | string,
    excludeIds: string[],
    search: string | undefined,
    limit: number,
  ): Promise<IIssue[]> {
    const query: Record<string, unknown> = {
      projectId,
      isArchived: false,
      _id: { $nin: excludeIds },
    };
    if (search) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [{ key: regex }, { title: regex }];
    }
    return IssueModel.find(query).sort({ _id: -1 }).limit(limit).exec();
  },

  async list(
    filter: ListIssuesFilter,
    cursor: string | undefined,
    limit: number,
    sort: IssueSort,
  ): Promise<CursorPaginationResult<IIssue>> {
    const query = buildFilterQuery(filter);

    if (sort === 'recent_created') {
      const rows = await IssueModel.find({ ...query, ...spreadCursorMatch(query, cursor) })
        .sort({ _id: -1 })
        .limit(limit + 1)
        .exec();
      return paginateResults(rows, limit);
    }

    if (sort === 'priority' || sort === 'status') {
      const lookupFrom = sort === 'priority' ? 'projectpriorities' : 'projectstatuses';
      const localField = sort === 'priority' ? 'priorityId' : 'statusId';
      const pipeline: PipelineStage[] = [
        { $match: query },
        { $lookup: { from: lookupFrom, localField, foreignField: '_id', as: '_sort' } },
        { $unwind: { path: '$_sort', preserveNullAndEmptyArrays: true } },
        { $sort: { '_sort.order': -1, _id: -1 } },
        { $limit: BOUNDED_SORT_FETCH_LIMIT },
      ];
      const rows = await IssueModel.aggregate<IIssue>(pipeline).exec();
      return { items: rows.slice(0, limit), nextCursor: null };
    }

    const sortSpec: Record<string, 1 | -1> =
      sort === 'recent_updated'
        ? { updatedAt: -1 }
        : sort === 'due_date'
          ? { dueDate: 1 }
          : { storyPoints: -1 };
    const rows = await IssueModel.find(query).sort(sortSpec).limit(BOUNDED_SORT_FETCH_LIMIT).exec();
    return { items: rows.slice(0, limit), nextCursor: null };
  },

  /**
   * Added in Phase 8 — runs an ALREADY-COMPILED Mongo filter (from the
   * Query Language compiler, `utils/queryLanguage/compiler.util.ts`)
   * against Issue, scoped to `projectIds`. A separate path from `list()`
   * above (Phase 5's fixed-filter-field list) rather than an extension of
   * it — `list()`'s `ListIssuesFilter` has no way to express OR/NOT or
   * arbitrary nesting, which a compiled query-language filter needs.
   * Same sort trade-off `list()` already documents: no `sort` (plain
   * `ORDER BY`-less query) gets real `_id`-cursor pagination; a custom
   * `ORDER BY` gets a single bounded window with `nextCursor: null`.
   */
  async searchCompiled(
    projectIds: (Types.ObjectId | string)[],
    compiledFilter: Record<string, unknown>,
    sort: Record<string, 1 | -1> | null,
    cursor: string | undefined,
    limit: number,
  ): Promise<CursorPaginationResult<IIssue>> {
    const scopedQuery = { projectId: { $in: projectIds }, isArchived: false, ...compiledFilter };

    if (!sort) {
      const rows = await IssueModel.find({ ...scopedQuery, ...buildCursorMatch(cursor) })
        .sort({ _id: -1 })
        .limit(limit + 1)
        .exec();
      return paginateResults(rows, limit);
    }

    const rows = await IssueModel.find(scopedQuery).sort(sort).limit(BOUNDED_SORT_FETCH_LIMIT).exec();
    return { items: rows.slice(0, limit), nextCursor: null };
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IIssue>): Promise<IIssue | null> {
    return IssueModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  incrementCounters(
    id: Types.ObjectId | string,
    deltas: Partial<
      Record<'commentCount' | 'attachmentCount' | 'watcherCount' | 'subtaskCount', number>
    >,
  ): Promise<IIssue | null> {
    return IssueModel.findByIdAndUpdate(id, { $inc: deltas }, { new: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueModel.deleteOne({ _id: id }).exec();
  },

  listSubtasks(parentIssueId: Types.ObjectId | string): Promise<IIssue[]> {
    return IssueModel.find({ parentIssueId, isArchived: false }).sort({ _id: 1 }).exec();
  },

  listEpicChildren(epicId: Types.ObjectId | string): Promise<IIssue[]> {
    return IssueModel.find({ epicId, isArchived: false }).sort({ _id: 1 }).exec();
  },

  countForProject(projectId: Types.ObjectId | string): Promise<number> {
    return IssueModel.countDocuments({ projectId, isArchived: false }).exec();
  },

  /** Added in Phase 8 — every Epic (`type: 'epic'`) across a set of projects, so `search.service.ts` can resolve an `epic = "..."` query-language token by title to the matching Epic issue ids in scope. Epics per project are few, so an unbounded fetch within the already-permission-narrowed scope is fine — same reasoning `projectStatusRepository.listForProjects` documents. */
  listEpicsForProjects(projectIds: (Types.ObjectId | string)[]): Promise<IIssue[]> {
    return IssueModel.find({ projectId: { $in: projectIds }, type: 'epic', isArchived: false }).exec();
  },

  /** `Version` has no hard FK to `Issue` (see `version.model.ts`) — its `issueCount` is a free-text match against the legacy `version`/`fixVersion` fields instead. */
  countByVersionName(projectId: Types.ObjectId | string, name: string): Promise<number> {
    const regex = new RegExp(`^${escapeRegex(name.trim())}$`, 'i');
    return IssueModel.countDocuments({
      projectId,
      isArchived: false,
      $or: [{ version: regex }, { fixVersion: regex }],
    }).exec();
  },

  /** Joins `ProjectStatus` to bucket by category (`done`/`blocked`) — the Issue itself only stores `statusId`, not the category. */
  async getStatsForProject(projectId: Types.ObjectId | string): Promise<IssueStats> {
    const projectObjectId = new Types.ObjectId(projectId);

    const [[categoryCounts], total, overdue] = await Promise.all([
      IssueModel.aggregate<{ done: number; blocked: number }>([
        { $match: { projectId: projectObjectId, isArchived: false } },
        {
          $lookup: {
            from: 'projectstatuses',
            localField: 'statusId',
            foreignField: '_id',
            as: 'status',
          },
        },
        { $unwind: { path: '$status', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: null,
            done: { $sum: { $cond: [{ $eq: ['$status.category', 'done'] }, 1, 0] } },
            blocked: { $sum: { $cond: [{ $eq: ['$status.category', 'blocked'] }, 1, 0] } },
          },
        },
      ]).exec(),
      IssueModel.countDocuments({ projectId, isArchived: false }).exec(),
      IssueModel.countDocuments({
        projectId,
        isArchived: false,
        completedAt: null,
        dueDate: { $lt: new Date() },
      }).exec(),
    ]);

    const completed = categoryCounts?.done ?? 0;
    return {
      total,
      completed,
      open: total - completed,
      overdue,
      blocked: categoryCounts?.blocked ?? 0,
    };
  },
};
