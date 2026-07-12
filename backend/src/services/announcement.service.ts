import type { AnnouncementDto } from '@/interfaces/notification.interface';
import type { CursorPageDto } from '@/interfaces/issue.interface';
import { announcementRepository } from '@/repositories/announcement.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { notificationService } from '@/services/notification.service';
import { emitToWorkspace } from '@/socket/socketManager';
import { env } from '@/config/env.config';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toAnnouncementDto } from '@/utils/notificationMapper.util';

/**
 * Workspace announcements — the spec's "Team Communication" section.
 * Publishing is gated by `workspace:manage` at the route (owner/admin);
 * reading is any workspace member. Publishing fans out an
 * `announcement_published` notification to every member (via the standard
 * dispatcher, so per-user preferences still apply) plus a live
 * `announcement:new` to the workspace room for the banner.
 */
export const announcementService = {
  async create(
    workspaceId: string,
    authorUserId: string,
    input: { title: string; body?: string; isPinned?: boolean; expiresAt?: string | null },
  ): Promise<AnnouncementDto> {
    const created = await announcementRepository.create({
      workspaceId,
      authorUserId,
      title: input.title,
      body: input.body ?? '',
      isPinned: input.isPinned ?? false,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    });

    const members = await workspaceMemberRepository.listAllForWorkspaceWithUsers(workspaceId);
    await notificationService.dispatch({
      recipientIds: members.map((member) => member.user._id.toString()),
      actorUserId: authorUserId,
      type: 'announcement_published',
      title: `New announcement: ${input.title}`,
      body: input.body ?? '',
      workspaceId,
      entityType: 'announcement',
      entityId: created._id.toString(),
      emailUrl: `${env.clientOrigin}/workspaces/${workspaceId}/announcements`,
    });
    emitToWorkspace(workspaceId, 'announcement:new', { announcementId: created._id.toString() });

    const withAuthor = await announcementRepository.findByIdWithAuthor(created._id.toString());
    if (!withAuthor) {
      throw new ApiError(500, 'Failed to load created announcement');
    }
    return toAnnouncementDto(withAuthor);
  },

  async list(
    workspaceId: string,
    options: { cursor?: string; limit?: number; activeOnly?: boolean },
  ): Promise<CursorPageDto<AnnouncementDto>> {
    const page = await announcementRepository.listForWorkspace(workspaceId, {
      cursor: options.cursor,
      limit: resolveLimit(options.limit),
      activeOnly: options.activeOnly,
    });
    return { items: page.items.map(toAnnouncementDto), nextCursor: page.nextCursor };
  },

  async update(
    announcementId: string,
    workspaceId: string,
    input: { title?: string; body?: string; isPinned?: boolean; expiresAt?: string | null },
  ): Promise<AnnouncementDto> {
    const existing = await announcementRepository.findById(announcementId);
    if (!existing || existing.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Announcement not found');
    }

    const update: Record<string, unknown> = {};
    if (input.title !== undefined) update.title = input.title;
    if (input.body !== undefined) update.body = input.body;
    if (input.isPinned !== undefined) update.isPinned = input.isPinned;
    if (input.expiresAt !== undefined) {
      update.expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
    }
    await announcementRepository.updateById(announcementId, update);
    emitToWorkspace(workspaceId, 'announcement:update', { announcementId });

    const reloaded = await announcementRepository.findByIdWithAuthor(announcementId);
    if (!reloaded) {
      throw new ApiError(500, 'Failed to load updated announcement');
    }
    return toAnnouncementDto(reloaded);
  },

  async remove(announcementId: string, workspaceId: string): Promise<void> {
    const existing = await announcementRepository.findById(announcementId);
    if (!existing || existing.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Announcement not found');
    }
    await announcementRepository.deleteById(announcementId);
    emitToWorkspace(workspaceId, 'announcement:update', { announcementId });
  },
};
