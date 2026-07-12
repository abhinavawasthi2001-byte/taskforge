import type { Types } from 'mongoose';

import {
  NotificationPreferenceModel,
  type INotificationPreference,
} from '@/models/notificationPreference.model';

export const notificationPreferenceRepository = {
  listForUser(userId: string): Promise<INotificationPreference[]> {
    return NotificationPreferenceModel.find({ userId }).exec();
  },

  /**
   * Every preference row relevant to gating a dispatch to `userIds` in
   * (workspaceId, projectId) scope — global rows plus rows matching either
   * scope id, fetched in ONE query; the service resolves
   * most-specific-wins per user in memory.
   */
  listForDispatch(
    userIds: Types.ObjectId[],
    workspaceId: Types.ObjectId | null,
    projectId: Types.ObjectId | null,
  ): Promise<INotificationPreference[]> {
    const scopes: Record<string, unknown>[] = [{ workspaceId: null, projectId: null }];
    if (workspaceId) scopes.push({ workspaceId, projectId: null });
    if (projectId) scopes.push({ projectId });
    return NotificationPreferenceModel.find({ userId: { $in: userIds }, $or: scopes }).exec();
  },

  /** Upsert by (user, scope) — the PATCH endpoint's "set my preference for this scope" semantics. */
  upsert(
    userId: string,
    workspaceId: string | null,
    projectId: string | null,
    update: Record<string, unknown>,
  ): Promise<INotificationPreference | null> {
    return NotificationPreferenceModel.findOneAndUpdate(
      { userId, workspaceId, projectId },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).exec();
  },

  async deleteById(id: string, userId: string): Promise<boolean> {
    const result = await NotificationPreferenceModel.deleteOne({ _id: id, userId }).exec();
    return result.deletedCount > 0;
  },

  /** Digest scheduler scan — every row asking for `frequency` whose last send predates `dueBefore` (or has never been sent). */
  listDigestDue(frequency: 'daily' | 'weekly', dueBefore: Date): Promise<INotificationPreference[]> {
    return NotificationPreferenceModel.find({
      digest: frequency,
      $or: [{ lastDigestSentAt: null }, { lastDigestSentAt: { $lt: dueBefore } }],
    }).exec();
  },

  async markDigestSent(id: Types.ObjectId): Promise<void> {
    await NotificationPreferenceModel.updateOne(
      { _id: id },
      { $set: { lastDigestSentAt: new Date() } },
    ).exec();
  },
};
