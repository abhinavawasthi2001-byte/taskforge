import { Types } from 'mongoose';

import { announcementRepository } from '@/repositories/announcement.repository';
import { notificationService } from '@/services/notification.service';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';

export const announcementService = {
  async createAnnouncement(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    userId: string | Types.ObjectId;
    title: string;
    content: string;
    isPinned?: boolean;
    pinnedUntil?: string | Date | null;
  }) {
    const announcement = await announcementRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      userId: new Types.ObjectId(data.userId),
      title: data.title,
      content: data.content,
      isPinned: data.isPinned ?? false,
      pinnedUntil: data.pinnedUntil ? new Date(data.pinnedUntil) : null,
    });

    const populated = await announcement.populate('userId', 'firstName lastName avatarUrl');

    // Notify all members
    if (data.projectId) {
      const projectMembers = await projectMemberRepository.listForProject(data.projectId.toString(), { limit: 100 });
      await Promise.all(
        projectMembers.items.map((m) =>
          notificationService.dispatch({
            userId: m.user._id.toString(),
            workspaceId: data.workspaceId,
            projectId: data.projectId,
            title: `New Project Announcement: ${data.title}`,
            message: data.content.substring(0, 150),
            type: 'announcement:published',
            targetType: 'announcement',
            targetId: populated._id,
          }),
        ),
      );
    } else {
      const workspaceMembers = await workspaceMemberRepository.listForWorkspace(data.workspaceId.toString(), { limit: 200 });
      await Promise.all(
        workspaceMembers.items.map((m) =>
          notificationService.dispatch({
            userId: m.user._id.toString(),
            workspaceId: data.workspaceId,
            projectId: null,
            title: `New Announcement: ${data.title}`,
            message: data.content.substring(0, 150),
            type: 'announcement:published',
            targetType: 'announcement',
            targetId: populated._id,
          }),
        ),
      );
    }

    return populated;
  },
};
