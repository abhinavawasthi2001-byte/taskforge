import { Router } from 'express';

import * as notificationController from '@/controllers/notification.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import { listNotificationsQuerySchema } from '@/validators/notification.validators';

/**
 * Everything here is the caller's OWN data — ownership is checked inside
 * `notification.service.ts` per row (a 404, never a 403, for someone
 * else's notification id, matching the app's non-disclosure posture), so
 * `authenticate` is the only middleware needed. Mounted at
 * /api/notifications.
 */
const router = Router();

router.use(authenticate);

router.get(
  '/',
  validateQuery(listNotificationsQuerySchema),
  asyncHandler(notificationController.listNotifications),
);
router.get('/counts', asyncHandler(notificationController.getNotificationCounts));
// Static path before parameterized ones so Express never treats "read-all" as an :id.
router.patch('/read-all', asyncHandler(notificationController.markAllNotificationsRead));
router.patch('/:id/read', asyncHandler(notificationController.markNotificationRead));
router.patch('/:id/unread', asyncHandler(notificationController.markNotificationUnread));
router.patch('/:id/archive', asyncHandler(notificationController.archiveNotification));
router.patch('/:id/unarchive', asyncHandler(notificationController.unarchiveNotification));
router.patch('/:id/star', asyncHandler(notificationController.starNotification));
router.patch('/:id/unstar', asyncHandler(notificationController.unstarNotification));
router.delete('/:id', asyncHandler(notificationController.deleteNotification));

export default router;
