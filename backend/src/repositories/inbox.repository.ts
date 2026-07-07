import { Types, type UpdateQuery } from 'mongoose';

import { InboxModel, type IInbox } from '@/models/inbox.model';

export const inboxRepository = {
  createOrUpdate(data: {
    userId: Types.ObjectId | string;
    workspaceId: Types.ObjectId | string;
    issueId: Types.ObjectId | string;
    type?: 'assigned' | 'mention' | 'watching' | 'unread';
    isRead?: boolean;
    isStarred?: boolean;
  }): Promise<IInbox> {
    const update: Record<string, any> = {};
    if (data.type) update.type = data.type;
    if (data.isRead !== undefined) update.isRead = data.isRead;
    if (data.isStarred !== undefined) update.isStarred = data.isStarred;

    return InboxModel.findOneAndUpdate(
      { userId: data.userId, issueId: data.issueId },
      { $set: { workspaceId: data.workspaceId, ...update } },
      { upsert: true, new: true },
    ).exec() as Promise<IInbox>;
  },

  findList(userId: Types.ObjectId | string, workspaceId: Types.ObjectId | string): Promise<IInbox[]> {
    return InboxModel.find({ userId, workspaceId, isArchived: false })
      .sort({ updatedAt: -1 })
      .populate({
        path: 'issueId',
        populate: [
          { path: 'statusId', select: 'name color' },
          { path: 'priorityId', select: 'name color' },
          { path: 'assigneeId', select: 'firstName lastName avatarUrl' },
        ],
      })
      .exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IInbox>): Promise<IInbox | null> {
    return InboxModel.findByIdAndUpdate(id, update, { new: true }).exec();
  },
};
