import type { Request, Response } from 'express';

import { boardColumnService } from '@/services/boardColumn.service';
import { boardColumnRepository } from '@/repositories/boardColumn.repository';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createColumn(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as {
    statusId: string;
    name: string;
    color?: string;
    icon?: string | null;
    wipLimit?: number | null;
    isDoneColumn?: boolean;
  };

  const boardDoc = req.board!;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const projectId = (boardDoc as any).projectId.toString() as string;

  const column = await boardColumnService.createColumn(
    { boardId, projectId, ...body },
    actorId,
  );

  sendSuccess(res, { statusCode: 201, message: 'Column created', data: { column } });
}

export async function listColumns(req: Request, res: Response): Promise<void> {
  const boardId = req.params.id as string;
  const columns = await boardColumnRepository.findByBoardId(boardId);
  sendSuccess(res, { message: 'Columns retrieved', data: { items: columns } });
}

export async function updateColumn(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const columnId = req.params.columnId as string;
  const body = req.body as {
    name?: string;
    color?: string;
    icon?: string | null;
    wipLimit?: number | null;
    isDoneColumn?: boolean;
    isCollapsed?: boolean;
  };

  const column = await boardColumnService.updateColumn(columnId, body, actorId);
  sendSuccess(res, { message: 'Column updated', data: { column } });
}

export async function deleteColumn(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const columnId = req.params.columnId as string;
  await boardColumnService.deleteColumn(columnId, actorId);
  sendSuccess(res, { message: 'Column deleted' });
}

export async function archiveColumn(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const columnId = req.params.columnId as string;
  const column = await boardColumnService.archiveColumn(columnId, actorId);
  sendSuccess(res, { message: 'Column archived', data: { column } });
}

export async function restoreColumn(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const columnId = req.params.columnId as string;
  const column = await boardColumnService.restoreColumn(columnId, actorId);
  sendSuccess(res, { message: 'Column restored', data: { column } });
}

export async function reorderColumns(req: Request, res: Response): Promise<void> {
  const actorId = req.auth!.userId;
  const boardId = req.params.id as string;
  const body = req.body as { columns: Array<{ id: string; order: number }> };
  const columns = await boardColumnService.reorderColumns(boardId, body.columns, actorId);
  sendSuccess(res, { message: 'Columns reordered', data: { items: columns } });
}
