import type { Request, Response } from 'express';

import { webhookService } from '@/services/webhook.service';
import { webhookRepository } from '@/repositories/webhook.repository';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createWebhook(req: Request, res: Response): Promise<void> {
  const webhook = await webhookService.createWebhook(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Webhook registered', data: { webhook } });
}

export async function listWebhooks(req: Request, res: Response): Promise<void> {
  const { workspaceId } = req.query as { workspaceId: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const webhooks = await webhookService.listWebhooks(workspaceId);
  sendSuccess(res, { message: 'Webhooks retrieved', data: { items: webhooks } });
}

export async function deleteWebhook(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await webhookService.deleteWebhook(id);
  sendSuccess(res, { message: 'Webhook deleted' });
}

export async function getLogs(req: Request, res: Response): Promise<void> {
  const webhookId = req.params.id as string;
  const logs = await webhookRepository.getLogs(webhookId);
  sendSuccess(res, { message: 'Webhook delivery logs retrieved', data: { items: logs } });
}
