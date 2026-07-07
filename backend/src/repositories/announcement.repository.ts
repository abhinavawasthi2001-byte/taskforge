import { Types } from 'mongoose';

import { AnnouncementModel, type IAnnouncement } from '@/models/announcement.model';

export const announcementRepository = {
  create(data: Partial<IAnnouncement>): Promise<IAnnouncement> {
    return AnnouncementModel.create(data);
  },

  findList(workspaceId: Types.ObjectId | string, projectId?: string | null): Promise<IAnnouncement[]> {
    const filter: Record<string, any> = { workspaceId };
    if (projectId) {
      filter.projectId = new Types.ObjectId(projectId);
    }
    return AnnouncementModel.find(filter)
      .sort({ isPinned: -1, createdAt: -1 })
      .populate('userId', 'firstName lastName avatarUrl')
      .exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await AnnouncementModel.deleteOne({ _id: id }).exec();
  },
};
