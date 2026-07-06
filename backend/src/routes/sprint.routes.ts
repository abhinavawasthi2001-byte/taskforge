import { Router } from 'express';

import * as sprintController from '@/controllers/sprint.controller';
import * as retroController from '@/controllers/retro.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { requireSprintAccess, requireSprintPermission } from '@/middlewares/sprintAccess.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createSprintSchema,
  updateSprintSchema,
  addIssuesToSprintSchema,
  createRetroItemSchema,
  addRetroCommentSchema,
  saveStandupSchema,
} from '@/validators/sprint.validators';

const router = Router();

router.use(authenticate);

// ── Sprint Collection ────────────────────────────────────────────────────────
router.post(
  '/',
  validateBody(createSprintSchema),
  asyncHandler(sprintController.createSprint),
);

router.get(
  '/',
  asyncHandler(sprintController.listSprints),
);

// ── Sprint Resource Routes ──────────────────────────────────────────────────
router.get('/:id', requireSprintAccess, asyncHandler(sprintController.getSprint));

router.patch(
  '/:id',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  validateBody(updateSprintSchema),
  asyncHandler(sprintController.updateSprint),
);

router.delete(
  '/:id',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  asyncHandler(sprintController.deleteSprint),
);

// ── Sprint Lifecycle actions ───────────────────────────────────────────────
router.post(
  '/:id/start',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  asyncHandler(sprintController.startSprint),
);

router.post(
  '/:id/complete',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  asyncHandler(sprintController.completeSprint),
);

router.post(
  '/:id/reopen',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  asyncHandler(sprintController.reopenSprint),
);

router.post(
  '/:id/cancel',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  asyncHandler(sprintController.cancelSprint),
);

// ── Issue mapping actions ───────────────────────────────────────────────────
router.post(
  '/:id/issues',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  validateBody(addIssuesToSprintSchema),
  asyncHandler(sprintController.addIssuesToSprint),
);

router.delete(
  '/:id/issues/:issueId',
  requireSprintAccess,
  requireSprintPermission('sprint:manage'),
  asyncHandler(sprintController.removeIssueFromSprint),
);

// ── Analytics & Dashboard ────────────────────────────────────────────────────
router.get('/:id/dashboard', requireSprintAccess, asyncHandler(sprintController.getSprintDashboard));
router.get('/:id/velocity', requireSprintAccess, asyncHandler(sprintController.getVelocity));
router.get('/:id/burndown', requireSprintAccess, asyncHandler(sprintController.getBurndown));
router.get('/:id/burnup', requireSprintAccess, asyncHandler(sprintController.getBurnup));

// ── Daily Standups ────────────────────────────────────────────────────────────
router.get('/:id/standups', requireSprintAccess, asyncHandler(sprintController.getStandups));
router.post(
  '/:id/standups',
  requireSprintAccess,
  validateBody(saveStandupSchema),
  asyncHandler(sprintController.saveStandup),
);

// ── Retrospectives ────────────────────────────────────────────────────────────
router.get('/:id/retro', requireSprintAccess, asyncHandler(retroController.listRetroItems));
router.post(
  '/:id/retro',
  requireSprintAccess,
  validateBody(createRetroItemSchema),
  asyncHandler(retroController.createRetroItem),
);

// Item specific sub-routes — uses authenticate directly as they target single retro cards
router.post(
  '/retro/:itemId/vote',
  asyncHandler(retroController.toggleVote),
);

router.post(
  '/retro/:itemId/comments',
  validateBody(addRetroCommentSchema),
  asyncHandler(retroController.addComment),
);

router.delete(
  '/retro/:itemId',
  asyncHandler(retroController.deleteRetroItem),
);

export default router;
