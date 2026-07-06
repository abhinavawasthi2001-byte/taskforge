import { Types } from 'mongoose';

import { SprintStandupModel, type ISprintStandup } from '@/models/sprintStandup.model';

export const sprintStandupRepository = {
  async saveUpdate(data: {
    sprintId: Types.ObjectId | string;
    userId: Types.ObjectId | string;
    yesterday: string;
    today: string;
    blockers?: string;
    date: Date;
  }): Promise<ISprintStandup> {
    const startOfDay = new Date(data.date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(data.date);
    endOfDay.setHours(23, 59, 59, 999);

    return SprintStandupModel.findOneAndUpdate(
      {
        sprintId: data.sprintId,
        userId: data.userId,
        date: { $gte: startOfDay, $lte: endOfDay },
      },
      {
        $set: {
          yesterday: data.yesterday,
          today: data.today,
          blockers: data.blockers ?? '',
          date: data.date,
        },
      },
      { upsert: true, new: true },
    ).exec() as Promise<ISprintStandup>;
  },

  findBySprintAndDate(
    sprintId: Types.ObjectId | string,
    date: Date,
  ): Promise<ISprintStandup[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    return SprintStandupModel.find({
      sprintId,
      date: { $gte: startOfDay, $lte: endOfDay },
    })
      .populate('userId', 'firstName lastName username avatarUrl')
      .exec();
  },

  async deleteBySprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintStandupModel.deleteMany({ sprintId }).exec();
  },
};
