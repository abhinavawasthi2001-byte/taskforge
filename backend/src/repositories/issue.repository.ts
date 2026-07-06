import { Types, type PipelineStage, type UpdateQuery } from 'mongoose';

import { IssueModel, type IIssue } from '@/models/issue.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export type IssueSort = 'created' | 'updated' | 'priority' | 'status' | 'due_date' | 'story_points';

export interface ListIssuesFilter {
  workspaceId: Types.ObjectId | string;
  projectId?: Types.ObjectId | string;
  assigneeId?: Types.ObjectId | string;
  reporterId?: Types.ObjectId | string;
  epicId?: Types.ObjectId | string;
  parentId?: Types.ObjectId | string;
  sprintId?: Types.ObjectId | string;
  labelIds?: (Types.ObjectId | string)[];
  priorityId?: Types.ObjectId | string;
  statusId?: Types.ObjectId | string;
  isArchived?: boolean;
  search?: string;
  filterType?:
    | 'all'
    | 'my'
    | 'assigned_to_me'
    | 'reported_by_me'
    | 'open'
    | 'closed'
    | 'overdue'
    | 'completed'
    | 'blocked'
    | 'high_priority'
    | 'recently_updated';
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const issueRepository = {
  create(data: Partial<IIssue>): Promise<IIssue> {
    return IssueModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssue | null> {
    return IssueModel.findById(id).exec();
  },

  findByKey(key: string): Promise<IIssue | null> {
    return IssueModel.findOne({ key: key.toUpperCase() }).exec();
  },

  async updateById(id: Types.ObjectId | string, update: UpdateQuery<IIssue>): Promise<IIssue | null> {
    return IssueModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueModel.deleteOne({ _id: id }).exec();
  },

  async list(
    filter: ListIssuesFilter,
    cursor: string | undefined,
    limit: number,
    sort: IssueSort,
    currentUserId?: string | Types.ObjectId,
  ): Promise<CursorPaginationResult<IIssue>> {
    const pipeline: PipelineStage[] = [];

    // 1. Core filters
    const matchQuery: Record<string, any> = {
      workspaceId: new Types.ObjectId(filter.workspaceId),
      isArchived: filter.isArchived ?? false,
    };

    if (filter.projectId) {
      matchQuery.projectId = new Types.ObjectId(filter.projectId);
    }
    if (filter.assigneeId) {
      matchQuery.assigneeId = filter.assigneeId === 'null' ? null : new Types.ObjectId(filter.assigneeId);
    }
    if (filter.reporterId) {
      matchQuery.reporterId = new Types.ObjectId(filter.reporterId);
    }
    if (filter.epicId) {
      matchQuery.epicId = filter.epicId === 'null' ? null : new Types.ObjectId(filter.epicId);
    }
    if (filter.parentId) {
      matchQuery.parentId = filter.parentId === 'null' ? null : new Types.ObjectId(filter.parentId);
    }
    if (filter.sprintId) {
      matchQuery.sprintId = filter.sprintId === 'null' ? null : new Types.ObjectId(filter.sprintId);
    }
    if (filter.priorityId) {
      matchQuery.priorityId = new Types.ObjectId(filter.priorityId);
    }
    if (filter.statusId) {
      matchQuery.statusId = new Types.ObjectId(filter.statusId);
    }
    if (filter.labelIds && filter.labelIds.length > 0) {
      matchQuery.labels = { $all: filter.labelIds.map((id) => new Types.ObjectId(id)) };
    }

    // FilterType quick overrides
    if (filter.filterType === 'my' || filter.filterType === 'assigned_to_me') {
      if (currentUserId) {
        matchQuery.assigneeId = new Types.ObjectId(currentUserId);
      }
    } else if (filter.filterType === 'reported_by_me') {
      if (currentUserId) {
        matchQuery.reporterId = new Types.ObjectId(currentUserId);
      }
    } else if (filter.filterType === 'recently_updated') {
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);
      matchQuery.updatedAt = { $gte: oneDayAgo };
    }

    // Cursor match
    if (cursor) {
      matchQuery._id = buildCursorMatch(cursor)._id;
    }

    pipeline.push({ $match: matchQuery });

    // Lookups for relational fields (Status and Priority orders)
    pipeline.push(
      {
        $lookup: {
          from: 'projectstatuses',
          localField: 'statusId',
          foreignField: '_id',
          as: 'statusInfo',
        },
      },
      { $unwind: { path: '$statusInfo', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'projectpriorities',
          localField: 'priorityId',
          foreignField: '_id',
          as: 'priorityInfo',
        },
      },
      { $unwind: { path: '$priorityInfo', preserveNullAndEmptyArrays: true } },
    );

    // Filter type status validations after lookup
    const postLookupMatch: Record<string, any> = {};
    if (filter.filterType === 'open') {
      postLookupMatch['statusInfo.category'] = { $ne: 'done' };
    } else if (filter.filterType === 'closed' || filter.filterType === 'completed') {
      postLookupMatch['statusInfo.category'] = 'done';
    } else if (filter.filterType === 'blocked') {
      postLookupMatch['statusInfo.category'] = 'blocked';
    } else if (filter.filterType === 'overdue') {
      postLookupMatch['statusInfo.category'] = { $ne: 'done' };
      postLookupMatch['dueDate'] = { $lt: new Date() };
    } else if (filter.filterType === 'high_priority') {
      postLookupMatch['priorityInfo.name'] = { $in: ['High', 'Critical', 'Urgent'] };
    }

    // Lookup Assignee & Reporter users for name search
    pipeline.push(
      {
        $lookup: {
          from: 'users',
          localField: 'assigneeId',
          foreignField: '_id',
          as: 'assigneeInfo',
        },
      },
      { $unwind: { path: '$assigneeInfo', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'reporterId',
          foreignField: '_id',
          as: 'reporterInfo',
        },
      },
      { $unwind: { path: '$reporterInfo', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'projectlabels',
          localField: 'labels',
          foreignField: '_id',
          as: 'labelInfos',
        },
      },
    );

    // Apply text search
    if (filter.search) {
      const searchRegex = new RegExp(escapeRegex(filter.search.trim()), 'i');
      postLookupMatch.$or = [
        { key: searchRegex },
        { title: searchRegex },
        { description: searchRegex },
        { 'assigneeInfo.firstName': searchRegex },
        { 'assigneeInfo.lastName': searchRegex },
        { 'reporterInfo.firstName': searchRegex },
        { 'reporterInfo.lastName': searchRegex },
        { 'labelInfos.name': searchRegex },
      ];
    }

    if (Object.keys(postLookupMatch).length > 0) {
      pipeline.push({ $match: postLookupMatch });
    }

    // Add sort fields
    pipeline.push({
      $addFields: {
        statusOrder: { $ifNull: ['$statusInfo.order', 999] },
        priorityOrder: { $ifNull: ['$priorityInfo.order', -1] }, // High priority has higher order
        hasDueDate: { $cond: [{ $eq: ['$dueDate', null] }, 1, 0] },
      },
    });

    // Sorting
    const sortStage: Record<string, 1 | -1> = {};
    if (sort === 'priority') {
      sortStage.priorityOrder = -1; // Highest priority first
      sortStage._id = -1;
    } else if (sort === 'status') {
      sortStage.statusOrder = 1; // Lowest order status first (Todo -> Done)
      sortStage._id = -1;
    } else if (sort === 'due_date') {
      sortStage.hasDueDate = 1; // Due dates first, nulls last
      sortStage.dueDate = 1;
      sortStage._id = -1;
    } else if (sort === 'updated') {
      sortStage.updatedAt = -1;
      sortStage._id = -1;
    } else if (sort === 'story_points') {
      sortStage.storyPoints = -1;
      sortStage._id = -1;
    } else {
      // Default: created
      sortStage._id = -1;
    }

    pipeline.push({ $sort: sortStage });
    pipeline.push({ $limit: limit + 1 });

    const rows = await IssueModel.aggregate<IIssue>(pipeline).exec();
    return paginateResults(rows, limit);
  },

  async countByEpic(epicId: Types.ObjectId | string): Promise<{ total: number; completed: number; pointsTotal: number; pointsCompleted: number }> {
    const issues = await IssueModel.find({ epicId: new Types.ObjectId(epicId), isArchived: false })
      .populate('statusId')
      .exec();

    let total = 0;
    let completed = 0;
    let pointsTotal = 0;
    let pointsCompleted = 0;

    for (const issue of issues) {
      total++;
      const category = (issue.statusId as any)?.category;
      const points = issue.storyPoints || 0;
      pointsTotal += points;

      if (category === 'done') {
        completed++;
        pointsCompleted += points;
      }
    }

    return { total, completed, pointsTotal, pointsCompleted };
  },

  async findTimelineAndMembersByEpic(epicId: Types.ObjectId | string): Promise<{ startDate: Date | null; dueDate: Date | null; memberIds: Types.ObjectId[] }> {
    const issues = await IssueModel.find({ epicId: new Types.ObjectId(epicId), isArchived: false }).exec();

    let startDate: Date | null = null;
    let dueDate: Date | null = null;
    const members = new Set<string>();

    for (const issue of issues) {
      if (issue.startDate) {
        if (!startDate || issue.startDate < startDate) {
          startDate = issue.startDate;
        }
      }
      if (issue.dueDate) {
        if (!dueDate || issue.dueDate > dueDate) {
          dueDate = issue.dueDate;
        }
      }
      if (issue.assigneeId) {
        members.add(issue.assigneeId.toString());
      }
    }

    return {
      startDate,
      dueDate,
      memberIds: Array.from(members).map((id) => new Types.ObjectId(id)),
    };
  },
};
