import type { Request, Response } from 'express';

import { notificationService } from '@/services/notification.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type {
  ListNotificationsQuery,
  UpdateNotificationPreferenceInput,
} from '@/validators/notification.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** GET /api/notifications */
export async function listNotifications(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as ListNotificationsQuery;
  const page = await notificationService.list(auth.userId, query);
  sendSuccess(res, { message: 'Notifications fetched', data: page });
}

/** GET /api/notifications/counts */
export async function getNotificationCounts(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const counts = await notificationService.counts(auth.userId);
  sendSuccess(res, { message: 'Notification counts fetched', data: { counts } });
}

/** PATCH /api/notifications/read-all */
export async function markAllNotificationsRead(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const updatedCount = await notificationService.markAllRead(auth.userId);
  sendSuccess(res, { message: 'All notifications marked read', data: { updatedCount } });
}

/** PATCH /api/notifications/:id/read */
export async function markNotificationRead(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const notification = await notificationService.setRead(req.params.id as string, auth.userId, true);
  sendSuccess(res, { message: 'Notification marked read', data: { notification } });
}

/** PATCH /api/notifications/:id/unread */
export async function markNotificationUnread(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const notification = await notificationService.setRead(req.params.id as string, auth.userId, false);
  sendSuccess(res, { message: 'Notification marked unread', data: { notification } });
}

/** PATCH /api/notifications/:id/archive */
export async function archiveNotification(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const notification = await notificationService.setArchived(
    req.params.id as string,
    auth.userId,
    true,
  );
  sendSuccess(res, { message: 'Notification archived', data: { notification } });
}

/** PATCH /api/notifications/:id/unarchive */
export async function unarchiveNotification(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const notification = await notificationService.setArchived(
    req.params.id as string,
    auth.userId,
    false,
  );
  sendSuccess(res, { message: 'Notification unarchived', data: { notification } });
}

/** PATCH /api/notifications/:id/star */
export async function starNotification(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const notification = await notificationService.setStarred(
    req.params.id as string,
    auth.userId,
    true,
  );
  sendSuccess(res, { message: 'Notification starred', data: { notification } });
}

/** PATCH /api/notifications/:id/unstar */
export async function unstarNotification(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const notification = await notificationService.setStarred(
    req.params.id as string,
    auth.userId,
    false,
  );
  sendSuccess(res, { message: 'Notification unstarred', data: { notification } });
}

/** DELETE /api/notifications/:id */
export async function deleteNotification(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await notificationService.remove(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Notification deleted' });
}

/** GET /api/preferences/notifications */
export async function listNotificationPreferences(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const preferences = await notificationService.listPreferences(auth.userId);
  sendSuccess(res, { message: 'Notification preferences fetched', data: { preferences } });
}

/** PATCH /api/preferences/notifications */
export async function updateNotificationPreference(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const input = req.body as UpdateNotificationPreferenceInput;
  const preference = await notificationService.upsertPreference(auth.userId, input);
  sendSuccess(res, { message: 'Notification preference saved', data: { preference } });
}

/** DELETE /api/preferences/notifications/:id */
export async function deleteNotificationPreference(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await notificationService.removePreference(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Notification preference reset' });
}
