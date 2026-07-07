import { Types, type UpdateQuery } from 'mongoose';

import { NotificationModel, type INotification } from '@/models/notification.model';

export const notificationRepository = {
  create(data: Partial<INotification>): Promise<INotification> {
    return NotificationModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<INotification | null> {
    return NotificationModel.findById(id).exec();
  },

  findList(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
    isRead?: boolean,
  ): Promise<INotification[]> {
    const filter: Record<string, any> = { userId, workspaceId, isArchived: false };
    if (isRead !== undefined) {
      filter.isRead = isRead;
    }
    return NotificationModel.find(filter).sort({ createdAt: -1 }).exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<INotification>): Promise<INotification | null> {
    return NotificationModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  markAllAsRead(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<any> {
    return NotificationModel.updateMany({ userId, workspaceId, isRead: false }, { $set: { isRead: true } }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await NotificationModel.deleteOne({ _id: id }).exec();
  },
};
