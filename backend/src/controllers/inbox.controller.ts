import type { Request, Response } from 'express';

import { inboxService } from '@/services/inbox.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function listInbox(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const items = await inboxService.listInbox(userId, workspaceId);
  sendSuccess(res, { message: 'Inbox items retrieved', data: { items } });
}

export async function toggleStar(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const { isStarred } = req.body as { isStarred: boolean };

  const inbox = await inboxService.toggleStar(id, isStarred);
  sendSuccess(res, { message: 'Inbox star updated', data: { inbox } });
}

export async function markRead(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const { isRead } = req.body as { isRead: boolean };

  const inbox = await inboxService.markRead(id, isRead);
  sendSuccess(res, { message: 'Inbox read state updated', data: { inbox } });
}

export async function archiveInbox(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const { isArchived } = req.body as { isArchived: boolean };

  const inbox = await inboxService.archiveInbox(id, isArchived);
  sendSuccess(res, { message: 'Inbox archive state updated', data: { inbox } });
}
