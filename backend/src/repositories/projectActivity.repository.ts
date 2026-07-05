import type { Types } from 'mongoose';

import { ProjectActivityModel, type IProjectActivity } from '@/models/projectActivity.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface ProjectActivityActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface ProjectActivityWithActor extends Omit<IProjectActivity, 'actorUserId'> {
  actorUserId: ProjectActivityActor;
}

const ACTOR_POPULATE_FIELDS = 'firstName lastName avatarUrl';

export const projectActivityRepository = {
  log(data: {
    projectId: Types.ObjectId;
    actorUserId: Types.ObjectId;
    action: string;
    metadata?: Record<string, unknown>;
  }): Promise<IProjectActivity> {
    return ProjectActivityModel.create(data);
  },

  async listForProject(
    projectId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<ProjectActivityWithActor>> {
    const rows = await ProjectActivityModel.find({
      projectId,
      ...buildCursorMatch(options.cursor),
    })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ actorUserId: ProjectActivityActor }>('actorUserId', ACTOR_POPULATE_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  listRecentForProject(
    projectId: Types.ObjectId | string,
    limit: number,
  ): Promise<ProjectActivityWithActor[]> {
    return ProjectActivityModel.find({ projectId })
      .sort({ _id: -1 })
      .limit(limit)
      .populate<{ actorUserId: ProjectActivityActor }>('actorUserId', ACTOR_POPULATE_FIELDS)
      .exec();
  },
};
