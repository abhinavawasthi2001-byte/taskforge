import { Router } from 'express';

import * as notificationController from '@/controllers/notification.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import { updateNotificationPreferenceSchema } from '@/validators/notification.validators';

/**
 * Mounted at /api/preferences — the spec's literal
 * `PATCH /api/preferences/notifications` endpoint, plus GET (the settings
 * page needs to render current state) and DELETE (removing a scoped row =
 * "reset this scope to default"). A `/preferences` root router (rather
 * than nesting under /notifications) leaves room for future preference
 * domains (appearance, locale) without a route migration.
 */
const router = Router();

router.use(authenticate);

router.get('/notifications', asyncHandler(notificationController.listNotificationPreferences));
router.patch(
  '/notifications',
  validateBody(updateNotificationPreferenceSchema),
  asyncHandler(notificationController.updateNotificationPreference),
);
router.delete(
  '/notifications/:id',
  asyncHandler(notificationController.deleteNotificationPreference),
);

export default router;
