import { Types } from 'mongoose';

import { NotificationPreferenceModel, type INotificationPreference } from '@/models/notificationPreference.model';

export const notificationPreferenceRepository = {
  async getOrCreate(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
  ): Promise<INotificationPreference> {
    let pref = await NotificationPreferenceModel.findOne({ userId, workspaceId }).exec();
    if (!pref) {
      pref = await NotificationPreferenceModel.create({
        userId: new Types.ObjectId(userId),
        workspaceId: new Types.ObjectId(workspaceId),
        globalEmail: true,
        globalPush: true,
        globalInApp: true,
        projectPreferences: [],
        digest: 'none',
      });
    }
    return pref;
  },

  async updatePreferences(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
    data: Partial<INotificationPreference>,
  ): Promise<INotificationPreference | null> {
    return NotificationPreferenceModel.findOneAndUpdate(
      { userId, workspaceId },
      { $set: data },
      { new: true, runValidators: true },
    ).exec();
  },
};
