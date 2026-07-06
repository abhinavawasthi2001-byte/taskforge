import type { Request, Response } from 'express';

import { boardService } from '@/services/board.service';
import { dragDropService } from '@/services/dragDrop.service';
import { boardActivityService } from '@/services/boardActivity.service';
import { boardRepository } from '@/repositories/board.repository';
import { boardFilterRepository } from '@/repositories/boardFilter.repository';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

// ── Board CRUD ────────────────────────────────────────────────────────────────

export async function createBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const body = req.body as {
    projectId: string;
    workspaceId: string;
    name: string;
    description?: string;
    boardType?: string;
    icon?: string | null;
    color?: string;
    visibility?: string;
  };

  const board = await boardService.createBoard(
    {
      projectId: body.projectId,
      workspaceId: body.workspaceId,
      name: body.name,
      description: body.description,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      boardType: body.boardType as any,
      icon: body.icon,
      color: body.color,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      visibility: body.visibility as 'public' | 'private' | undefined,
      ownerId: actorId,
    },
    actorId,
  );

  sendSuccess(res, { statusCode: 201, message: 'Board created', data: { board } });
}

export async function listBoards(req: Request, res: Response): Promise<void> {
  const query = req.validatedQuery as {
    projectId: string;
    isArchived?: string;
    boardType?: string;
    cursor?: string;
    limit?: string;
  };

  const limit = Math.min(Number(query.limit ?? 20), 100);
  const result = await boardRepository.list(
    {
      projectId: query.projectId,
      isArchived: query.isArchived === 'true',
      boardType: query.boardType,
    },
    query.cursor,
    limit,
  );

  sendSuccess(res, { message: 'Boards retrieved', data: result });
}

export async function getBoard(req: Request, res: Response): Promise<void> {
  const board = req.board!;
  sendSuccess(res, { message: 'Board retrieved', data: { board } });
}

export async function updateBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as {
    name?: string;
    description?: string;
    icon?: string | null;
    color?: string;
    visibility?: string;
  };

  const updated = await boardService.updateBoard(boardId, {
    ...body,
    visibility: body.visibility as 'public' | 'private' | undefined,
  }, actorId);
  sendSuccess(res, { message: 'Board updated', data: { board: updated } });
}

export async function deleteBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;

  await boardService.deleteBoard(boardId, actorId);
  sendSuccess(res, { message: 'Board deleted' });
}

export async function archiveBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;

  const board = await boardService.archiveBoard(boardId, actorId);
  sendSuccess(res, { message: 'Board archived', data: { board } });
}

export async function restoreBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;

  const board = await boardService.restoreBoard(boardId, actorId);
  sendSuccess(res, { message: 'Board restored', data: { board } });
}

export async function duplicateBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as { name: string };

  const board = await boardService.duplicateBoard(boardId, body.name, actorId);
  sendSuccess(res, { statusCode: 201, message: 'Board duplicated', data: { board } });
}

export async function favoriteBoard(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isFavorite = !((req.board as any)?.isFavorite ?? false);
  const updated = await boardRepository.updateById(boardId, { $set: { isFavorite } });
  sendSuccess(res, {
    message: isFavorite ? 'Board favorited' : 'Board unfavorited',
    data: { board: updated },
  });
}

export async function pinBoard(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isPinned = !((req.board as any)?.isPinned ?? false);
  const updated = await boardRepository.updateById(boardId, { $set: { isPinned } });
  sendSuccess(res, {
    message: isPinned ? 'Board pinned' : 'Board unpinned',
    data: { board: updated },
  });
}

// ── Board Dashboard ───────────────────────────────────────────────────────────

export async function getBoardDashboard(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectId = (req.board as any).projectId.toString() as string;

  const stats = await boardService.getBoardDashboard(boardId, projectId);
  sendSuccess(res, { message: 'Dashboard retrieved', data: { stats } });
}

// ── Board Activity ────────────────────────────────────────────────────────────

export async function getBoardActivity(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  const { limit = '50', skip = '0' } = req.query as { limit?: string; skip?: string };

  const items = await boardActivityService.getActivity(boardId, Number(limit), Number(skip));
  sendSuccess(res, { message: 'Activity retrieved', data: { items } });
}

// ── Full Board State (Kanban) ─────────────────────────────────────────────────

export async function getBoardWithIssues(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  const result = await dragDropService.getBoardWithIssues(boardId);
  sendSuccess(res, { message: 'Board issues retrieved', data: result });
}

// ── Drag & Drop ───────────────────────────────────────────────────────────────

export async function moveIssue(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as { issueId: string; targetColumnId: string; order: number };

  await dragDropService.moveIssue({ boardId, ...body }, actorId);
  sendSuccess(res, { message: 'Issue moved' });
}

export async function reorderIssues(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as { columnId: string; issueIds: string[] };

  await dragDropService.reorderIssues({ boardId, ...body }, actorId);
  sendSuccess(res, { message: 'Issues reordered' });
}

// ── Backlog ───────────────────────────────────────────────────────────────────

export async function getBacklog(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectId = (req.board as any).projectId.toString() as string;

  const query = req.query as {
    search?: string;
    priorityId?: string;
    assigneeId?: string;
    limit?: string;
    skip?: string;
  };

  const result = await dragDropService.getBacklog(boardId, projectId, {
    search: query.search,
    priorityId: query.priorityId,
    assigneeId: query.assigneeId,
    limit: query.limit ? Number(query.limit) : undefined,
    skip: query.skip ? Number(query.skip) : undefined,
  });

  sendSuccess(res, { message: 'Backlog retrieved', data: result });
}

export async function moveBacklogIssueToBoard(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as { issueId: string; targetColumnId: string; order?: number };

  await dragDropService.moveBacklogIssueToBoard({ boardId, ...body }, actorId);
  sendSuccess(res, { message: 'Issue moved to board' });
}

// ── Saved Filters ─────────────────────────────────────────────────────────────

export async function getBoardFilters(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  const userId = req.auth!.userId;
  const filters = await boardFilterRepository.findByBoardAndUser(boardId, userId);
  sendSuccess(res, { message: 'Filters retrieved', data: { items: filters } });
}

export async function createBoardFilter(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  const userId = req.auth!.userId;
  const body = req.body as { name: string; filterData: Record<string, unknown> };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filter = await boardFilterRepository.create({
    boardId: boardId as any,
    userId: userId as any,
    name: body.name,
    filterData: body.filterData,
  });
  sendSuccess(res, { statusCode: 201, message: 'Filter saved', data: { filter } });
}

export async function deleteBoardFilter(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const filterId = req.params.filterId as string;

  const filter = await boardFilterRepository.findById(filterId);
  if (!filter) throw new ApiError(404, 'Filter not found');
  if (filter.userId.toString() !== userId) {
    throw new ApiError(403, 'You can only delete your own filters');
  }

  await boardFilterRepository.deleteById(filterId);
  sendSuccess(res, { message: 'Filter deleted' });
}
