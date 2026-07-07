import type { Request, Response } from 'express';

import { analyticsService } from '@/services/analytics.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function getSprintBurndown(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const workspaceId = req.query.workspaceId as string;

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const burndown = await analyticsService.getBurndownData(sprintId);
  sendSuccess(res, { message: 'Sprint burndown retrieved', data: burndown });
}

export async function getSprintBurnup(req: Request, res: Response): Promise<void> {
  const sprintId = req.params.id as string;
  const data = await analyticsService.getBurnupData(sprintId);
  sendSuccess(res, { message: 'Sprint burnup retrieved', data });
}

export async function getProjectVelocity(req: Request, res: Response): Promise<void> {
  const projectId = req.params.id as string;
  const workspaceId = req.query.workspaceId as string;

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const velocity = await analyticsService.getProjectVelocity(projectId, workspaceId);
  sendSuccess(res, { message: 'Project velocity retrieved', data: velocity });
}

export async function getWorkspaceSummary(req: Request, res: Response): Promise<void> {
  const workspaceId = req.query.workspaceId as string;

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const summary = await analyticsService.getWorkspaceSummary(workspaceId);
  sendSuccess(res, { message: 'Workspace summary retrieved', data: summary });
}

export async function getWorkspaceWorkload(req: Request, res: Response): Promise<void> {
  const workspaceId = req.query.workspaceId as string;

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const workload = await analyticsService.getWorkspaceWorkload(workspaceId);
  sendSuccess(res, { message: 'Workspace workload stats retrieved', data: workload });
}
