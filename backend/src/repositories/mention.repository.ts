import { Types } from 'mongoose';

import { MentionModel, type IMention } from '@/models/mention.model';

export const mentionRepository = {
  create(data: Partial<IMention>): Promise<IMention> {
    return MentionModel.create(data);
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<IMention[]> {
    return MentionModel.find({ userId, workspaceId }).sort({ createdAt: -1 }).exec();
  },

  async markAsRead(id: Types.ObjectId | string): Promise<void> {
    await MentionModel.updateOne({ _id: id }, { $set: { isRead: true } }).exec();
  },
};
