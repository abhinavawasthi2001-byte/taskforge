import type { Request, Response } from 'express';

import { workflowService } from '@/services/workflow.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createWorkflow(req: Request, res: Response): Promise<void> {
  const workflow = await workflowService.createWorkflow(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Workflow created', data: { workflow } });
}

export async function listWorkflows(req: Request, res: Response): Promise<void> {
  const { workspaceId, projectId } = req.query as { workspaceId: string; projectId?: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const workflows = await workflowService.listWorkflows(workspaceId, projectId || null);
  sendSuccess(res, { message: 'Workflows retrieved', data: { items: workflows } });
}

export async function updateWorkflow(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const workflow = await workflowService.updateWorkflow(id, req.body);

  if (!workflow) throw new ApiError(404, 'Workflow not found');

  sendSuccess(res, { message: 'Workflow updated', data: { workflow } });
}

export async function deleteWorkflow(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await workflowService.deleteWorkflow(id);
  sendSuccess(res, { message: 'Workflow deleted' });
}
