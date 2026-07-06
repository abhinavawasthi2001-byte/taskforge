import type { Request, Response } from 'express';

import { retrospectiveService } from '@/services/retrospective.service';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createRetroItem(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const sprintId = req.params.id as string;
  const body = req.body;

  const retroItem = await retrospectiveService.addRetroItem({
    sprintId: sprintId as any,
    userId: userId as any,
    ...body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Retro item posted', data: { retroItem } });
}

export async function listRetroItems(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const items = await retrospectiveService.listRetroItems(sprintId);
  sendSuccess(res, { message: 'Retro items retrieved', data: { items } });
}

export async function toggleVote(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const itemId = req.params.itemId as string;

  const retroItem = await retrospectiveService.toggleVote(itemId, userId);
  sendSuccess(res, { message: 'Vote updated', data: { retroItem } });
}

export async function addComment(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const itemId = req.params.itemId as string;
  const { content } = req.body as { content: string };

  const retroItem = await retrospectiveService.addComment(itemId, {
    userId,
    username: req.auth!.role,
    avatarUrl: null,
    content,
  });

  sendSuccess(res, { message: 'Comment added', data: { retroItem } });
}

export async function deleteRetroItem(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const itemId = req.params.itemId as string;

  await retrospectiveService.deleteRetroItem(itemId, userId);
  sendSuccess(res, { message: 'Retro item deleted' });
}
