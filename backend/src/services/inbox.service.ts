import { Types } from 'mongoose';

import { inboxRepository } from '@/repositories/inbox.repository';
import type { IInbox } from '@/models/inbox.model';

export const inboxService = {
  async listInbox(userId: string | Types.ObjectId, workspaceId: string | Types.ObjectId): Promise<IInbox[]> {
    return inboxRepository.findList(userId, workspaceId);
  },

  async toggleStar(id: string, isStarred: boolean): Promise<IInbox | null> {
    return inboxRepository.updateById(id, { $set: { isStarred } });
  },

  async markRead(id: string, isRead: boolean): Promise<IInbox | null> {
    return inboxRepository.updateById(id, { $set: { isRead } });
  },

  async archiveInbox(id: string, isArchived: boolean): Promise<IInbox | null> {
    return inboxRepository.updateById(id, { $set: { isArchived } });
  },
};
