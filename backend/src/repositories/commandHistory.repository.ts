import { Types } from 'mongoose';

import { COMMAND_HISTORY_LIMIT_PER_USER } from '@/constants/search.constants';
import { CommandHistoryModel, type ICommandHistory } from '@/models/commandHistory.model';

export const commandHistoryRepository = {
  async record(
    userId: Types.ObjectId,
    workspaceId: Types.ObjectId,
    commandId: string,
    label: string,
  ): Promise<void> {
    await CommandHistoryModel.create({ userId, workspaceId, commandId, label, executedAt: new Date() });

    const excessIds = await CommandHistoryModel.find({ userId })
      .sort({ executedAt: -1 })
      .skip(COMMAND_HISTORY_LIMIT_PER_USER)
      .select('_id')
      .exec();
    if (excessIds.length > 0) {
      await CommandHistoryModel.deleteMany({ _id: { $in: excessIds.map((row) => row._id) } }).exec();
    }
  },

  listForUser(userId: Types.ObjectId | string, limit: number): Promise<ICommandHistory[]> {
    return CommandHistoryModel.find({ userId }).sort({ executedAt: -1 }).limit(limit).exec();
  },

  /** Most-executed commands recently — powers a "Frequently used" section distinct from strict recency. */
  async listMostFrequent(
    userId: Types.ObjectId | string,
    limit: number,
  ): Promise<{ commandId: string; label: string; count: number }[]> {
    return CommandHistoryModel.aggregate([
      { $match: { userId: new Types.ObjectId(userId) } },
      { $group: { _id: '$commandId', label: { $last: '$label' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
      { $project: { _id: 0, commandId: '$_id', label: 1, count: 1 } },
    ]).exec();
  },
};
