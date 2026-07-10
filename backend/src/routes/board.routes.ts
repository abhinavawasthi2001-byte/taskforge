import { Router } from 'express';

import * as boardController from '@/controllers/board.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import {
  requireBoardAccess,
  requireBoardFilterAccess,
  requireColumnAccess,
  requireProjectAccessForBoardCreate,
  requireProjectAccessForBoardList,
} from '@/middlewares/boardAccess.middleware';
import { requireProjectPermission } from '@/middlewares/projectAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  activityQuerySchema,
  backlogMoveSchema,
  backlogQuerySchema,
  createBoardFilterSchema,
  createBoardSchema,
  createColumnSchema,
  duplicateBoardSchema,
  listBoardsQuerySchema,
  moveIssuesSchema,
  reorderColumnsSchema,
  updateBoardFilterSchema,
  updateBoardSchema,
  updateColumnSchema,
} from '@/validators/board.validators';

const router = Router();

router.use(authenticate);

// ── Boards ───────────────────────────────────────────────────────────────
router.post(
  '/',
  requireProjectAccessForBoardCreate,
  requireProjectPermission('board:manage'),
  validateBody(createBoardSchema),
  asyncHandler(boardController.createBoard),
);
router.get(
  '/',
  validateQuery(listBoardsQuerySchema),
  requireProjectAccessForBoardList,
  asyncHandler(boardController.listBoards),
);

router.get('/:id', requireBoardAccess, asyncHandler(boardController.getBoard));
router.patch(
  '/:id',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  validateBody(updateBoardSchema),
  asyncHandler(boardController.updateBoard),
);
router.delete(
  '/:id',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  asyncHandler(boardController.deleteBoard),
);
router.post(
  '/:id/archive',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  asyncHandler(boardController.archiveBoard),
);
router.post(
  '/:id/restore',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  asyncHandler(boardController.restoreBoard),
);
// "Duplicate" and "Clone" from the spec's CRUD list — one endpoint, same as Phase 5's issue duplicate/clone consolidation.
router.post(
  '/:id/duplicate',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  validateBody(duplicateBoardSchema),
  asyncHandler(boardController.duplicateBoard),
);
// Favorite/Pin are personal bookmarks, not structural changes — any member who can see the board may toggle their own.
router.post('/:id/favorite', requireBoardAccess, asyncHandler(boardController.favoriteBoard));
router.post('/:id/pin', requireBoardAccess, asyncHandler(boardController.pinBoard));

router.get('/:id/dashboard', requireBoardAccess, asyncHandler(boardController.getBoardDashboard));

// ── Columns ──────────────────────────────────────────────────────────────
router.post(
  '/:id/columns',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  validateBody(createColumnSchema),
  asyncHandler(boardController.createColumn),
);
// Flat, per the spec's literal endpoint list (not nested under /:boardId/).
router.patch(
  '/columns/:id',
  requireColumnAccess,
  requireProjectPermission('board:manage'),
  validateBody(updateColumnSchema),
  asyncHandler(boardController.updateColumn),
);
router.delete(
  '/columns/:id',
  requireColumnAccess,
  requireProjectPermission('board:manage'),
  asyncHandler(boardController.deleteColumn),
);
router.patch(
  '/:id/reorder-columns',
  requireBoardAccess,
  requireProjectPermission('board:manage'),
  validateBody(reorderColumnsSchema),
  asyncHandler(boardController.reorderColumns),
);

// ── Drag & drop ──────────────────────────────────────────────────────────
// `board:move_issue` — deliberately narrower than `board:manage`, see projectRoles.constants.ts.
router.patch(
  '/:id/move-issue',
  requireBoardAccess,
  requireProjectPermission('board:move_issue'),
  validateBody(moveIssuesSchema),
  asyncHandler(boardController.moveIssue),
);
router.patch(
  '/:id/reorder-issues',
  requireBoardAccess,
  requireProjectPermission('board:move_issue'),
  validateBody(moveIssuesSchema),
  asyncHandler(boardController.reorderIssues),
);

// ── Backlog ──────────────────────────────────────────────────────────────
router.get(
  '/:id/backlog',
  requireBoardAccess,
  validateQuery(backlogQuerySchema),
  asyncHandler(boardController.getBacklog),
);
router.post(
  '/:id/backlog/move',
  requireBoardAccess,
  requireProjectPermission('board:move_issue'),
  validateBody(backlogMoveSchema),
  asyncHandler(boardController.moveBacklogIssue),
);

// ── Saved filters ────────────────────────────────────────────────────────
// Not in the spec's literal endpoint list — added because "Saved Filters"/"Manage Filters" can't be implemented without them (same reconciliation Phase 5 documented for its own additions).
router.get('/:id/filters', requireBoardAccess, asyncHandler(boardController.listFilters));
router.post(
  '/:id/filters',
  requireBoardAccess,
  validateBody(createBoardFilterSchema),
  asyncHandler(boardController.createFilter),
);
router.patch(
  '/filters/:id',
  requireBoardFilterAccess,
  validateBody(updateBoardFilterSchema),
  asyncHandler(boardController.updateFilter),
);
router.delete(
  '/filters/:id',
  requireBoardFilterAccess,
  asyncHandler(boardController.deleteFilter),
);

// ── Activity ─────────────────────────────────────────────────────────────
router.get(
  '/:id/activity',
  requireBoardAccess,
  validateQuery(activityQuerySchema),
  asyncHandler(boardController.getBoardActivity),
);

export default router;
