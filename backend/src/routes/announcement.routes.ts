import { Router } from 'express';

import * as announcementController from '@/controllers/announcement.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import {
  requireWorkspaceMemberFromBody,
  requireWorkspaceMemberFromQuery,
} from '@/middlewares/searchAccess.middleware';
import { requireWorkspacePermission } from '@/middlewares/workspaceAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createAnnouncementSchema,
  listAnnouncementsQuerySchema,
  updateAnnouncementSchema,
} from '@/validators/notification.validators';

/**
 * Mounted at /api/announcements. Flat routes (workspaceId in body/query,
 * not a /workspaces/:id/ segment) per the spec's literal endpoint list —
 * the same shape Phase 8's search routes use, guarded by the same
 * flat-route membership middlewares. Publishing/editing/deleting needs
 * `workspace:manage` (owner/admin); reading needs membership only.
 */
const router = Router();

router.use(authenticate);

router.post(
  '/',
  validateBody(createAnnouncementSchema),
  requireWorkspaceMemberFromBody,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(announcementController.createAnnouncement),
);
router.get(
  '/',
  validateQuery(listAnnouncementsQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(announcementController.listAnnouncements),
);
router.patch(
  '/:id',
  validateBody(updateAnnouncementSchema),
  requireWorkspaceMemberFromBody,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(announcementController.updateAnnouncement),
);
router.delete(
  '/:id',
  validateQuery(listAnnouncementsQuerySchema.pick({ workspaceId: true })),
  requireWorkspaceMemberFromQuery,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(announcementController.deleteAnnouncement),
);

export default router;
