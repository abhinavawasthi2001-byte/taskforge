import type { Types } from 'mongoose';

import type { SprintActivityAction } from '@/constants/sprint.constants';
import { SprintActivityModel, type ISprintActivity } from '@/models/sprintActivity.model';

export interface SprintActivityActor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface SprintActivityWithActor extends Omit<ISprintActivity, 'actorUserId'> {
  actorUserId: SprintActivityActor;
}

const ACTOR_FIELDS = 'firstName lastName avatarUrl';

export const sprintActivityRepository = {
  log(data: {
    sprintId: Types.ObjectId;
    actorUserId: Types.ObjectId;
    action: SprintActivityAction;
    metadata?: Record<string, unknown>;
  }): Promise<ISprintActivity> {
    return SprintActivityModel.create(data);
  },

  async listRecentForSprint(
    sprintId: Types.ObjectId | string,
    limit: number,
  ): Promise<SprintActivityWithActor[]> {
    const rows = await SprintActivityModel.find({ sprintId })
      .sort({ _id: -1 })
      .limit(limit)
      .populate<{ actorUserId: SprintActivityActor }>('actorUserId', ACTOR_FIELDS)
      .exec();
    return rows as unknown as SprintActivityWithActor[];
  },

  async deleteAllForBoard(sprintIds: (Types.ObjectId | string)[]): Promise<void> {
    await SprintActivityModel.deleteMany({ sprintId: { $in: sprintIds } }).exec();
  },
};
