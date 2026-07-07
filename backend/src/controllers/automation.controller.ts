import type { Request, Response } from 'express';

import { automationService } from '@/services/automation.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createRule(req: Request, res: Response): Promise<void> {
  const rule = await automationService.createRule(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Automation rule created', data: { rule } });
}

export async function listRules(req: Request, res: Response): Promise<void> {
  const { workspaceId, projectId } = req.query as { workspaceId: string; projectId?: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const rules = await automationService.listRules(workspaceId, projectId || null);
  sendSuccess(res, { message: 'Automation rules retrieved', data: { items: rules } });
}

export async function updateRule(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const rule = await automationService.updateRule(id, req.body);

  if (!rule) throw new ApiError(404, 'Rule not found');

  sendSuccess(res, { message: 'Automation rule updated', data: { rule } });
}

export async function deleteRule(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await automationService.deleteRule(id);
  sendSuccess(res, { message: 'Automation rule deleted' });
}
