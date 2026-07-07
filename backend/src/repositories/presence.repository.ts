import { Types } from 'mongoose';

import { PresenceModel, type IPresence } from '@/models/presence.model';

export const presenceRepository = {
  async updatePresence(
    userId: Types.ObjectId | string,
    status: 'online' | 'offline' | 'away',
    currentProjectId?: string | null,
    currentIssueId?: string | null,
  ): Promise<IPresence> {
    const update: Record<string, any> = { status, lastSeen: new Date() };
    if (currentProjectId !== undefined) update.currentProjectId = currentProjectId ? new Types.ObjectId(currentProjectId) : null;
    if (currentIssueId !== undefined) update.currentIssueId = currentIssueId ? new Types.ObjectId(currentIssueId) : null;

    return PresenceModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      { $set: update },
      { upsert: true, new: true },
    ).exec() as Promise<IPresence>;
  },

  findOnlineUsers(): Promise<IPresence[]> {
    return PresenceModel.find({ status: { $in: ['online', 'away'] } })
      .populate('userId', 'firstName lastName avatarUrl')
      .exec();
  },
};
