import { Types } from 'mongoose';

import { CommandHistoryModel, type ICommandHistory } from '@/models/commandHistory.model';

export const commandHistoryRepository = {
  async logCommand(userId: Types.ObjectId | string, command: string): Promise<ICommandHistory> {
    await CommandHistoryModel.findOneAndUpdate(
      { userId, command },
      { $set: { runAt: new Date() } },
      { upsert: true, new: true },
    ).exec();

    // Maintain max 10 command history items
    const count = await CommandHistoryModel.countDocuments({ userId }).exec();
    if (count > 10) {
      const oldest = await CommandHistoryModel.find({ userId }).sort({ runAt: 1 }).limit(1).exec();
      if (oldest.length > 0) {
        await CommandHistoryModel.deleteOne({ _id: oldest[0]._id }).exec();
      }
    }

    return CommandHistoryModel.findOne({ userId, command }).exec() as Promise<ICommandHistory>;
  },

  findList(userId: Types.ObjectId | string): Promise<ICommandHistory[]> {
    return CommandHistoryModel.find({ userId }).sort({ runAt: -1 }).exec();
  },
};
