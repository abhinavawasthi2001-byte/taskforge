import type { Types } from 'mongoose';

import { WorkspaceActivityModel, type IWorkspaceActivity } from '@/models/workspaceActivity.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface WorkspaceActivityActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

/** Shape returned once `actorUserId` is populated — used by both list methods below. */
export interface WorkspaceActivityWithActor extends Omit<IWorkspaceActivity, 'actorUserId'> {
  actorUserId: WorkspaceActivityActor;
}

const ACTOR_POPULATE_FIELDS = 'firstName lastName avatarUrl';

export const workspaceActivityRepository = {
  log(data: {
    workspaceId: Types.ObjectId;
    actorUserId: Types.ObjectId;
    action: string;
    metadata?: Record<string, unknown>;
  }): Promise<IWorkspaceActivity> {
    return WorkspaceActivityModel.create(data);
  },

  async listForWorkspace(
    workspaceId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<WorkspaceActivityWithActor>> {
    const rows = await WorkspaceActivityModel.find({
      workspaceId,
      ...buildCursorMatch(options.cursor),
    })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ actorUserId: WorkspaceActivityActor }>('actorUserId', ACTOR_POPULATE_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  listRecentForWorkspace(
    workspaceId: Types.ObjectId | string,
    limit: number,
  ): Promise<WorkspaceActivityWithActor[]> {
    return WorkspaceActivityModel.find({ workspaceId })
      .sort({ _id: -1 })
      .limit(limit)
      .populate<{ actorUserId: WorkspaceActivityActor }>('actorUserId', ACTOR_POPULATE_FIELDS)
      .exec();
  },
};
