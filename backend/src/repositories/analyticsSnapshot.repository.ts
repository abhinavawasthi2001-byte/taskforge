import { Types } from 'mongoose';

import { AnalyticsSnapshotModel, type IAnalyticsSnapshot } from '@/models/analyticsSnapshot.model';

export const analyticsSnapshotRepository = {
  async getSnapshot(
    workspaceId: Types.ObjectId | string,
    key: string,
  ): Promise<IAnalyticsSnapshot | null> {
    return AnalyticsSnapshotModel.findOne({
      workspaceId: new Types.ObjectId(workspaceId),
      key,
      expiresAt: { $gt: new Date() },
    }).exec();
  },

  async setSnapshot(
    workspaceId: Types.ObjectId | string,
    projectId: Types.ObjectId | string | null,
    key: string,
    data: Record<string, any>,
    ttlSeconds = 300, // 5 minutes cache default
  ): Promise<IAnalyticsSnapshot> {
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
    return AnalyticsSnapshotModel.findOneAndUpdate(
      { workspaceId: new Types.ObjectId(workspaceId), key },
      {
        $set: {
          projectId: projectId ? new Types.ObjectId(projectId) : null,
          data,
          expiresAt,
        },
      },
      { upsert: true, new: true },
    ).exec() as Promise<IAnalyticsSnapshot>;
  },
};
