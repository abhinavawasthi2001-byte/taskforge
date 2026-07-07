import type { Request, Response } from 'express';

import { announcementService } from '@/services/announcement.service';
import { announcementRepository } from '@/repositories/announcement.repository';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createAnnouncement(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const announcement = await announcementService.createAnnouncement({
    userId,
    ...req.body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Announcement published', data: { announcement } });
}

export async function listAnnouncements(req: Request, res: Response): Promise<void> {
  const { workspaceId, projectId } = req.query as { workspaceId: string; projectId?: string };
  const items = await announcementRepository.findList(workspaceId, projectId || null);
  sendSuccess(res, { message: 'Announcements retrieved', data: { items } });
}

export async function deleteAnnouncement(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await announcementRepository.deleteById(id);
  sendSuccess(res, { message: 'Announcement deleted' });
}
