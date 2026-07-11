import { Router } from 'express';

import * as sprintController from '@/controllers/sprint.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { requireProjectPermission } from '@/middlewares/projectAccess.middleware';
import {
  requireBoardAccessForSprintCreate,
  requireBoardAccessForSprintList,
  requireSprintAccess,
  requireSprintGoalAccess,
} from '@/middlewares/sprintAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  activityQuerySchema,
  createRetrospectiveItemSchema,
  createSprintGoalSchema,
  createSprintSchema,
  duplicateSprintSchema,
  listSprintsQuerySchema,
  listStandupsQuerySchema,
  setRetrospectiveItemActionDoneSchema,
  sprintIssueSchema,
  updateRetrospectiveSchema,
  updateSprintGoalSchema,
  updateSprintSchema,
  upsertStandupSchema,
} from '@/validators/sprint.validators';

const router = Router();

router.use(authenticate);

// ── Sprints ──────────────────────────────────────────────────────────────
// `sprint:manage` gates the full lifecycle (create/edit/delete/archive/
// duplicate/start/complete/reopen/cancel) — same posture as `board:manage`
// in Phase 6. See projectRoles.constants.ts's Phase 7 doc comment.
router.post(
  '/',
  requireBoardAccessForSprintCreate,
  requireProjectPermission('sprint:manage'),
  validateBody(createSprintSchema),
  asyncHandler(sprintController.createSprint),
);
router.get(
  '/',
  validateQuery(listSprintsQuerySchema),
  requireBoardAccessForSprintList,
  asyncHandler(sprintController.listSprints),
);

router.get('/:id', requireSprintAccess, asyncHandler(sprintController.getSprint));
router.patch(
  '/:id',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(updateSprintSchema),
  asyncHandler(sprintController.updateSprint),
);
router.delete(
  '/:id',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.deleteSprint),
);
router.post(
  '/:id/archive',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.archiveSprint),
);
router.post(
  '/:id/restore',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.restoreSprint),
);
router.post(
  '/:id/duplicate',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(duplicateSprintSchema),
  asyncHandler(sprintController.duplicateSprint),
);
router.post(
  '/:id/start',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.startSprint),
);
router.post(
  '/:id/complete',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.completeSprint),
);
router.post(
  '/:id/reopen',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.reopenSprint),
);
router.post(
  '/:id/cancel',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.cancelSprint),
);

// ── Planning ─────────────────────────────────────────────────────────────
// `sprint:plan` — deliberately narrower than `sprint:manage`, mirrors
// `board:move_issue`'s reasoning exactly (see projectRoles.constants.ts).
router.get('/:id/planning', requireSprintAccess, asyncHandler(sprintController.getPlanningData));
router.post(
  '/:id/issues',
  requireSprintAccess,
  requireProjectPermission('sprint:plan'),
  validateBody(sprintIssueSchema),
  asyncHandler(sprintController.addSprintIssue),
);
router.delete(
  '/:id/issues/:issueId',
  requireSprintAccess,
  requireProjectPermission('sprint:plan'),
  asyncHandler(sprintController.removeSprintIssue),
);

// ── Dashboard / analytics ──────────────────────────────────────────────
router.get('/:id/dashboard', requireSprintAccess, asyncHandler(sprintController.getSprintDashboard));
router.get('/:id/burndown', requireSprintAccess, asyncHandler(sprintController.getBurndown));
router.get('/:id/burnup', requireSprintAccess, asyncHandler(sprintController.getBurnup));
router.get('/:id/velocity', requireSprintAccess, asyncHandler(sprintController.getVelocity));
router.get(
  '/:id/activity',
  requireSprintAccess,
  validateQuery(activityQuerySchema),
  asyncHandler(sprintController.getSprintActivity),
);

// ── Goals ──────────────────────────────────────────────────────────────
router.get('/:id/goals', requireSprintAccess, asyncHandler(sprintController.listSprintGoals));
router.post(
  '/:id/goals',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(createSprintGoalSchema),
  asyncHandler(sprintController.createSprintGoal),
);
// Flat, per the same convention `board.routes.ts` uses for `/columns/:id`.
router.patch(
  '/goals/:id',
  requireSprintGoalAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(updateSprintGoalSchema),
  asyncHandler(sprintController.updateSprintGoal),
);
router.delete(
  '/goals/:id',
  requireSprintGoalAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(sprintController.deleteSprintGoal),
);

// ── Retrospective ────────────────────────────────────────────────────────
// Participating (adding/voting on items) needs no permission beyond project
// membership — only toggling `isAnonymous` (a configuration decision) is
// gated by `sprint:manage`. See projectRoles.constants.ts's Phase 7 note.
router.get('/:id/retrospective', requireSprintAccess, asyncHandler(sprintController.getRetrospective));
router.patch(
  '/:id/retrospective',
  requireSprintAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(updateRetrospectiveSchema),
  asyncHandler(sprintController.updateRetrospective),
);
router.post(
  '/:id/retrospective/items',
  requireSprintAccess,
  validateBody(createRetrospectiveItemSchema),
  asyncHandler(sprintController.addRetrospectiveItem),
);
router.delete(
  '/:id/retrospective/items/:itemId',
  requireSprintAccess,
  asyncHandler(sprintController.removeRetrospectiveItem),
);
router.patch(
  '/:id/retrospective/items/:itemId/action-done',
  requireSprintAccess,
  validateBody(setRetrospectiveItemActionDoneSchema),
  asyncHandler(sprintController.setRetrospectiveItemActionDone),
);
router.post(
  '/:id/retrospective/items/:itemId/vote',
  requireSprintAccess,
  asyncHandler(sprintController.toggleRetrospectiveVote),
);

// ── Standups ─────────────────────────────────────────────────────────────
// Submitting a standup needs no permission beyond project membership either.
router.get(
  '/:id/standups',
  requireSprintAccess,
  validateQuery(listStandupsQuerySchema),
  asyncHandler(sprintController.listStandups),
);
router.post(
  '/:id/standups',
  requireSprintAccess,
  validateBody(upsertStandupSchema),
  asyncHandler(sprintController.upsertStandup),
);
router.get(
  '/:id/standups/suggest',
  requireSprintAccess,
  asyncHandler(sprintController.suggestStandup),
);

export default router;
