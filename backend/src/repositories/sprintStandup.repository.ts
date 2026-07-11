import { Types, type UpdateQuery } from 'mongoose';

import { SprintStandupModel, type ISprintStandup } from '@/models/sprintStandup.model';

export const sprintStandupRepository = {
  /** One row per user per day, upserted — resubmitting the same day's standup edits it in place rather than creating a duplicate. */
  upsert(
    sprintId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
    date: Date,
    data: Partial<ISprintStandup>,
  ): Promise<ISprintStandup> {
    return SprintStandupModel.findOneAndUpdate(
      { sprintId, userId, date },
      { $set: data },
      { new: true, upsert: true },
    ).exec() as Promise<ISprintStandup>;
  },

  findById(id: Types.ObjectId | string): Promise<ISprintStandup | null> {
    return SprintStandupModel.findById(id).exec();
  },

  findForUserAndDate(
    sprintId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
    date: Date,
  ): Promise<ISprintStandup | null> {
    return SprintStandupModel.findOne({ sprintId, userId, date }).exec();
  },

  listForSprint(sprintId: Types.ObjectId | string): Promise<ISprintStandup[]> {
    return SprintStandupModel.find({ sprintId }).sort({ date: -1 }).exec();
  },

  listForUser(
    sprintId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
    limit: number,
  ): Promise<ISprintStandup[]> {
    return SprintStandupModel.find({ sprintId, userId }).sort({ date: -1 }).limit(limit).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<ISprintStandup>,
  ): Promise<ISprintStandup | null> {
    return SprintStandupModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteAllForBoard(sprintIds: (Types.ObjectId | string)[]): Promise<void> {
    await SprintStandupModel.deleteMany({ sprintId: { $in: sprintIds } }).exec();
  },
};
