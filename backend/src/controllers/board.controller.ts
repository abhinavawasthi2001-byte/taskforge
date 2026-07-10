import type { Request, Response } from 'express';

import { boardService } from '@/services/board.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

function requireBoard(req: Request): NonNullable<Request['board']> {
  if (!req.board) {
    throw new ApiError(500, 'Route is missing requireBoardAccess middleware');
  }
  return req.board;
}

/** POST /api/boards */
export async function createBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = await boardService.create(auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Board created', data: { board } });
}

/** GET /api/boards */
export async function listBoards(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const page = await boardService.list(auth.userId, req.validatedQuery as never);
  sendSuccess(res, { message: 'Boards fetched', data: page });
}

/** GET /api/boards/:id — returns the full Kanban data (columns hydrated with cards) so the Board page needs exactly one request. */
export async function getBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const data = await boardService.getBoardData(board.id, auth.userId);
  sendSuccess(res, { message: 'Board fetched', data });
}

/** PATCH /api/boards/:id */
export async function updateBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const dto = await boardService.update(board.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Board updated', data: { board: dto } });
}

/** DELETE /api/boards/:id */
export async function deleteBoard(req: Request, res: Response): Promise<void> {
  const board = requireBoard(req);
  await boardService.remove(board.id);
  sendSuccess(res, { message: 'Board deleted' });
}

/** POST /api/boards/:id/archive */
export async function archiveBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.archive(board.id, auth.userId);
  sendSuccess(res, { message: 'Board archived' });
}

/** POST /api/boards/:id/restore */
export async function restoreBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.restore(board.id, auth.userId);
  sendSuccess(res, { message: 'Board restored' });
}

/** POST /api/boards/:id/duplicate */
export async function duplicateBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const dto = await boardService.duplicate(board.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Board duplicated', data: { board: dto } });
}

/** POST /api/boards/:id/favorite */
export async function favoriteBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const data = await boardService.toggleFavorite(board.id, auth.userId);
  sendSuccess(res, { message: 'Favorite toggled', data });
}

/** POST /api/boards/:id/pin */
export async function pinBoard(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const data = await boardService.togglePin(board.id, auth.userId);
  sendSuccess(res, { message: 'Pin toggled', data });
}

/** GET /api/boards/:id/dashboard */
export async function getBoardDashboard(req: Request, res: Response): Promise<void> {
  const board = requireBoard(req);
  const stats = await boardService.getDashboard(board.id);
  sendSuccess(res, { message: 'Board dashboard fetched', data: { stats } });
}

// ── Columns ──────────────────────────────────────────────────────────────

/** POST /api/boards/:id/columns */
export async function createColumn(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const column = await boardService.createColumn(board.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Column created', data: { column } });
}

/** PATCH /api/boards/columns/:id */
export async function updateColumn(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const column = await boardService.updateColumn(req.params.id as string, auth.userId, board.id, req.body);
  sendSuccess(res, { message: 'Column updated', data: { column } });
}

/** DELETE /api/boards/columns/:id */
export async function deleteColumn(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.deleteColumn(req.params.id as string, auth.userId, board.id);
  sendSuccess(res, { message: 'Column deleted' });
}

/** PATCH /api/boards/:id/reorder-columns */
export async function reorderColumns(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.reorderColumns(board.id, auth.userId, (req.body as { columnIds: string[] }).columnIds);
  sendSuccess(res, { message: 'Columns reordered' });
}

// ── Drag & drop ──────────────────────────────────────────────────────────

/** PATCH /api/boards/:id/move-issue */
export async function moveIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.moveIssues(board.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Issue moved' });
}

/** PATCH /api/boards/:id/reorder-issues — same operation as `moveIssue`, see `board.service.ts#moveIssues`. */
export async function reorderIssues(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.moveIssues(board.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Issues reordered' });
}

// ── Backlog ──────────────────────────────────────────────────────────────

/** GET /api/boards/:id/backlog */
export async function getBacklog(req: Request, res: Response): Promise<void> {
  const board = requireBoard(req);
  const page = await boardService.listBacklog(board.id, req.validatedQuery as never);
  sendSuccess(res, { message: 'Backlog fetched', data: page });
}

/** POST /api/boards/:id/backlog/move — same operation as `moveIssue`, see `board.service.ts#moveIssues`. */
export async function moveBacklogIssue(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  await boardService.moveIssues(board.id, auth.userId, req.body);
  sendSuccess(res, { message: 'Issue moved' });
}

// ── Saved filters ──────────────────────────────────────────────────────────

/** GET /api/boards/:id/filters */
export async function listFilters(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const items = await boardService.listFilters(board.id, auth.userId);
  sendSuccess(res, { message: 'Filters fetched', data: { items } });
}

/** POST /api/boards/:id/filters */
export async function createFilter(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const board = requireBoard(req);
  const filter = await boardService.createFilter(board.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Filter created', data: { filter } });
}

/** PATCH /api/boards/filters/:id */
export async function updateFilter(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const filter = await boardService.updateFilter(req.params.id as string, auth.userId, req.body);
  sendSuccess(res, { message: 'Filter updated', data: { filter } });
}

/** DELETE /api/boards/filters/:id */
export async function deleteFilter(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await boardService.deleteFilter(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Filter deleted' });
}

// ── Activity ───────────────────────────────────────────────────────────────

/** GET /api/boards/:id/activity */
export async function getBoardActivity(req: Request, res: Response): Promise<void> {
  const board = requireBoard(req);
  const page = await boardService.getActivity(board.id, req.validatedQuery as never);
  sendSuccess(res, { message: 'Board activity fetched', data: page });
}
