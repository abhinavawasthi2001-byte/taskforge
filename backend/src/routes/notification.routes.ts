import { Router } from 'express';

import * as notificationController from '@/controllers/notification.controller';
import * as activityController from '@/controllers/activity.controller';
import * as announcementController from '@/controllers/announcement.controller';
import * as inboxController from '@/controllers/inbox.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  updatePreferencesSchema,
  createAnnouncementSchema,
  toggleInboxStarSchema,
  toggleInboxReadSchema,
  toggleInboxArchiveSchema,
} from '@/validators/notification.validators';

const router = Router();

router.use(authenticate);

// ── Notifications CRUD & Actions ─────────────────────────────────────────────
router.get('/', asyncHandler(notificationController.listNotifications));
router.patch('/:id/read', asyncHandler(notificationController.markAsRead));
router.patch('/read-all', asyncHandler(notificationController.markAllAsRead));
router.delete('/:id', asyncHandler(notificationController.deleteNotification));

// ── Preferences settings ─────────────────────────────────────────────────────
router.get('/preferences', asyncHandler(notificationController.getPreferences));
router.patch(
  '/preferences',
  validateBody(updatePreferencesSchema),
  asyncHandler(notificationController.updatePreferences),
);

// ── Activity Timelines logs ──────────────────────────────────────────────────
router.get('/activity/workspace/:id', asyncHandler(activityController.listWorkspaceActivity));
router.get('/activity/project/:id', asyncHandler(activityController.listProjectActivity));
router.get('/activity/issue/:id', asyncHandler(activityController.listIssueActivity));

// ── Announcements Feeds ──────────────────────────────────────────────────────
router.post(
  '/announcements',
  validateBody(createAnnouncementSchema),
  asyncHandler(announcementController.createAnnouncement),
);
router.get('/announcements', asyncHandler(announcementController.listAnnouncements));
router.delete('/announcements/:id', asyncHandler(announcementController.deleteAnnouncement));

// ── Inbox Queues ─────────────────────────────────────────────────────────────
router.get('/inbox', asyncHandler(inboxController.listInbox));
router.patch('/:id/star', validateBody(toggleInboxStarSchema), asyncHandler(inboxController.toggleStar));
router.patch('/:id/inbox-read', validateBody(toggleInboxReadSchema), asyncHandler(inboxController.markRead));
router.patch('/:id/archive', validateBody(toggleInboxArchiveSchema), asyncHandler(inboxController.archiveInbox));

export default router;
