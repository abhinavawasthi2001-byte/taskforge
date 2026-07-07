import type { Request, Response } from 'express';

import { notificationRepository } from '@/repositories/notification.repository';
import { notificationPreferenceRepository } from '@/repositories/notificationPreference.repository';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId, isRead } = req.query as { workspaceId: string; isRead?: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const filterRead = isRead !== undefined ? isRead === 'true' : undefined;

  const notifications = await notificationRepository.findList(userId, workspaceId, filterRead);
  sendSuccess(res, { message: 'Notifications retrieved', data: { items: notifications } });
}

export async function markAsRead(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const notification = await notificationRepository.updateById(id, { $set: { isRead: true } });
  sendSuccess(res, { message: 'Notification marked as read', data: { notification } });
}

export async function markAllAsRead(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.body as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId is required');

  await notificationRepository.markAllAsRead(userId, workspaceId);
  sendSuccess(res, { message: 'All notifications marked as read' });
}

export async function deleteNotification(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await notificationRepository.updateById(id, { $set: { isArchived: true } });
  sendSuccess(res, { message: 'Notification archived' });
}

// ── Notification Preferences ─────────────────────────────────────────────────

export async function getPreferences(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId is required');

  const preference = await notificationPreferenceRepository.getOrCreate(userId, workspaceId);
  sendSuccess(res, { message: 'Preferences retrieved', data: { preference } });
}

export async function updatePreferences(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId, ...updates } = req.body;

  const preference = await notificationPreferenceRepository.updatePreferences(userId, workspaceId, updates);
  sendSuccess(res, { message: 'Preferences updated', data: { preference } });
}
