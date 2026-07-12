import type { Types } from 'mongoose';

import type { ActivityAction } from '@/constants/notification.constants';
import { ActivityModel, type IActivity } from '@/models/activity.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';
import type { PopulatedActor, WithActor } from '@/utils/notificationMapper.util';

const ACTOR_FIELDS = 'firstName lastName avatarUrl';

export interface ActivityListFilters {
  cursor?: string;
  limit: number;
  action?: ActivityAction;
  actorUserId?: string;
}

export const activityRepository = {
  log(data: {
    workspaceId: Types.ObjectId;
    projectId?: Types.ObjectId | null;
    issueId?: Types.ObjectId | null;
    actorUserId: Types.ObjectId;
    action: ActivityAction;
    metadata?: Record<string, unknown>;
  }): Promise<IActivity> {
    return ActivityModel.create({
      ...data,
      projectId: data.projectId ?? null,
      issueId: data.issueId ?? null,
      metadata: data.metadata ?? {},
    });
  },

  async listForWorkspaces(
    workspaceIds: (Types.ObjectId | string)[],
    filters: ActivityListFilters,
  ): Promise<CursorPaginationResult<WithActor<IActivity, 'actorUserId'>>> {
    const query: Record<string, unknown> = {
      workspaceId: workspaceIds.length === 1 ? workspaceIds[0] : { $in: workspaceIds },
      ...buildCursorMatch(filters.cursor),
    };
    if (filters.action) query.action = filters.action;
    if (filters.actorUserId) query.actorUserId = filters.actorUserId;

    const rows = await ActivityModel.find(query)
      .sort({ _id: -1 })
      .limit(filters.limit + 1)
      .populate<{ actorUserId: PopulatedActor | null }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows, filters.limit);
  },

  async listForProject(
    projectId: string,
    filters: ActivityListFilters,
  ): Promise<CursorPaginationResult<WithActor<IActivity, 'actorUserId'>>> {
    const query: Record<string, unknown> = { projectId, ...buildCursorMatch(filters.cursor) };
    if (filters.action) query.action = filters.action;
    if (filters.actorUserId) query.actorUserId = filters.actorUserId;

    const rows = await ActivityModel.find(query)
      .sort({ _id: -1 })
      .limit(filters.limit + 1)
      .populate<{ actorUserId: PopulatedActor | null }>('actorUserId', ACTOR_FIELDS)
      .exec();

    return paginateResults(rows, filters.limit);
  },
};
