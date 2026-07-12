import { Router } from 'express';

import * as activityController from '@/controllers/activity.controller';
import * as inboxController from '@/controllers/inbox.controller';
import * as presenceController from '@/controllers/presence.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { requireProjectAccess } from '@/middlewares/projectAccess.middleware';
import { requireWorkspaceMemberFromQuery } from '@/middlewares/searchAccess.middleware';
import { requireWorkspaceMember } from '@/middlewares/workspaceAccess.middleware';
import { validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  inboxListQuerySchema,
  listActivityQuerySchema,
  presenceQuerySchema,
} from '@/validators/notification.validators';

/**
 * Three routers in one file (activity, inbox, presence) because each is a
 * handful of read-only endpoints sharing the same validators — splitting
 * them into three route files would triple the boilerplate for nine GETs.
 * Mount points: /api/activity, /api/inbox, /api/presence.
 */

export const activityRouter = Router();
activityRouter.use(authenticate);

activityRouter.get(
  '/',
  validateQuery(listActivityQuerySchema),
  asyncHandler(activityController.listMyActivity),
);
// `requireWorkspaceMember` reads `:workspaceId` (or `:id`) from params — the
// spec's literal /api/activity/workspace/:id shape works with the nested-route guard as-is.
activityRouter.get(
  '/workspace/:workspaceId',
  validateQuery(listActivityQuerySchema),
  requireWorkspaceMember,
  asyncHandler(activityController.listWorkspaceActivityFeed),
);
// `requireProjectAccess` reads `:id` — the param name below is deliberate.
activityRouter.get(
  '/project/:id',
  validateQuery(listActivityQuerySchema),
  requireProjectAccess,
  asyncHandler(activityController.listProjectActivityFeed),
);

export const inboxRouter = Router();
inboxRouter.use(authenticate);

inboxRouter.get('/', asyncHandler(inboxController.getInboxSummary));
inboxRouter.get(
  '/mentions',
  validateQuery(inboxListQuerySchema),
  asyncHandler(inboxController.listInboxMentions),
);
inboxRouter.get(
  '/watching',
  validateQuery(inboxListQuerySchema),
  asyncHandler(inboxController.listInboxWatching),
);

export const presenceRouter = Router();
presenceRouter.use(authenticate);

presenceRouter.get(
  '/',
  validateQuery(presenceQuerySchema),
  requireWorkspaceMemberFromQuery,
  asyncHandler(presenceController.getWorkspacePresence),
);
