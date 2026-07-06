import { Router } from 'express';

import * as boardController from '@/controllers/board.controller';
import * as columnController from '@/controllers/boardColumn.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { requireBoardAccess, requireBoardPermission } from '@/middlewares/boardAccess.middleware';
import { requireWorkspaceMemberForProjectCreate } from '@/middlewares/projectAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  backlogMoveSchema,
  createBoardFilterSchema,
  createBoardSchema,
  createColumnSchema,
  duplicateBoardSchema,
  listBoardsQuerySchema,
  moveIssueSchema,
  reorderColumnsSchema,
  reorderIssuesSchema,
  updateBoardSchema,
  updateColumnSchema,
} from '@/validators/board.validators';

const router = Router();

router.use(authenticate);

// ── Board Collection ──────────────────────────────────────────────────────────
// POST /api/boards — create a board (requires workspace membership + project membership)
// `workspaceId` is in the body, same pattern as POST /api/projects
router.post(
  '/',
  requireWorkspaceMemberForProjectCreate,
  validateBody(createBoardSchema),
  asyncHandler(boardController.createBoard),
);

// GET /api/boards — list boards for a project (workspaceId + projectId in query)
router.get(
  '/',
  validateQuery(listBoardsQuerySchema),
  asyncHandler(boardController.listBoards),
);

// ── Board Resource Routes ─────────────────────────────────────────────────────
// All routes below load and validate the board via requireBoardAccess

router.get('/:id', requireBoardAccess, asyncHandler(boardController.getBoard));

router.patch(
  '/:id',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  validateBody(updateBoardSchema),
  asyncHandler(boardController.updateBoard),
);

router.delete(
  '/:id',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  asyncHandler(boardController.deleteBoard),
);

router.post(
  '/:id/archive',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  asyncHandler(boardController.archiveBoard),
);

router.post(
  '/:id/restore',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  asyncHandler(boardController.restoreBoard),
);

router.post(
  '/:id/duplicate',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  validateBody(duplicateBoardSchema),
  asyncHandler(boardController.duplicateBoard),
);

router.post('/:id/favorite', requireBoardAccess, asyncHandler(boardController.favoriteBoard));
router.post('/:id/pin', requireBoardAccess, asyncHandler(boardController.pinBoard));

router.get('/:id/dashboard', requireBoardAccess, asyncHandler(boardController.getBoardDashboard));
router.get('/:id/activity', requireBoardAccess, asyncHandler(boardController.getBoardActivity));

// ── Board Issues (full board state for Kanban) ────────────────────────────────
router.get('/:id/issues', requireBoardAccess, asyncHandler(boardController.getBoardWithIssues));

// ── Drag & Drop ───────────────────────────────────────────────────────────────
router.patch(
  '/:id/move-issue',
  requireBoardAccess,
  requireBoardPermission('issue:edit'),
  validateBody(moveIssueSchema),
  asyncHandler(boardController.moveIssue),
);

router.patch(
  '/:id/reorder-issues',
  requireBoardAccess,
  requireBoardPermission('issue:edit'),
  validateBody(reorderIssuesSchema),
  asyncHandler(boardController.reorderIssues),
);

// ── Columns ───────────────────────────────────────────────────────────────────
router.get('/:id/columns', requireBoardAccess, asyncHandler(columnController.listColumns));

router.post(
  '/:id/columns',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  validateBody(createColumnSchema),
  asyncHandler(columnController.createColumn),
);

router.patch(
  '/:id/reorder-columns',
  requireBoardAccess,
  requireBoardPermission('board:manage'),
  validateBody(reorderColumnsSchema),
  asyncHandler(columnController.reorderColumns),
);

// Column resource routes — uses :columnId param (no board access re-check;
// service validates column.boardId === req.params.id)
router.patch(
  '/columns/:columnId',
  authenticate,
  validateBody(updateColumnSchema),
  asyncHandler(columnController.updateColumn),
);

router.delete(
  '/columns/:columnId',
  authenticate,
  asyncHandler(columnController.deleteColumn),
);

router.post(
  '/columns/:columnId/archive',
  authenticate,
  asyncHandler(columnController.archiveColumn),
);

router.post(
  '/columns/:columnId/restore',
  authenticate,
  asyncHandler(columnController.restoreColumn),
);

// ── Backlog ───────────────────────────────────────────────────────────────────
router.get('/:id/backlog', requireBoardAccess, asyncHandler(boardController.getBacklog));

router.post(
  '/:id/backlog/move',
  requireBoardAccess,
  requireBoardPermission('issue:edit'),
  validateBody(backlogMoveSchema),
  asyncHandler(boardController.moveBacklogIssueToBoard),
);

// ── Saved Filters ─────────────────────────────────────────────────────────────
router.get('/:id/filters', requireBoardAccess, asyncHandler(boardController.getBoardFilters));

router.post(
  '/:id/filters',
  requireBoardAccess,
  validateBody(createBoardFilterSchema),
  asyncHandler(boardController.createBoardFilter),
);

router.delete(
  '/filters/:filterId',
  authenticate,
  asyncHandler(boardController.deleteBoardFilter),
);

export default router;
