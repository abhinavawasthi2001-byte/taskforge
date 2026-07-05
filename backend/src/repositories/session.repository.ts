import type { Types } from 'mongoose';

import { SessionModel, type ISession } from '@/models/session.model';

export const sessionRepository = {
  create(data: {
    userId: Types.ObjectId;
    browser: string;
    os: string;
    ipAddress: string;
    location: string;
  }): Promise<ISession> {
    return SessionModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISession | null> {
    return SessionModel.findById(id).exec();
  },

  listActiveForUser(userId: Types.ObjectId | string): Promise<ISession[]> {
    return SessionModel.find({ userId, revokedAt: null }).sort({ lastActiveAt: -1 }).exec();
  },

  async touch(id: Types.ObjectId | string): Promise<void> {
    await SessionModel.updateOne({ _id: id }, { lastActiveAt: new Date() }).exec();
  },

  async revoke(id: Types.ObjectId | string): Promise<void> {
    await SessionModel.updateOne({ _id: id, revokedAt: null }, { revokedAt: new Date() }).exec();
  },

  async revokeAllForUser(userId: Types.ObjectId | string, exceptSessionId?: string): Promise<void> {
    const filter = exceptSessionId
      ? { userId, revokedAt: null, _id: { $ne: exceptSessionId } }
      : { userId, revokedAt: null };
    await SessionModel.updateMany(filter, { revokedAt: new Date() }).exec();
  },
};
