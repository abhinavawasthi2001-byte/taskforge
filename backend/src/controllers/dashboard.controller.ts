import type { Request, Response } from 'express';

import { dashboardService } from '@/services/dashboard.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createDashboard(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const dashboard = await dashboardService.createDashboard({
    userId,
    ...req.body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Dashboard created', data: { dashboard } });
}

export async function getDashboard(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const dashboard = await dashboardService.getDashboard(id);

  if (!dashboard) throw new ApiError(404, 'Dashboard not found');

  sendSuccess(res, { message: 'Dashboard retrieved', data: { dashboard } });
}

export async function listDashboards(req: Request, res: Response): Promise<void> {
  const { workspaceId, projectId } = req.query as { workspaceId: string; projectId?: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const dashboards = await dashboardService.listDashboards(workspaceId, projectId || null);
  sendSuccess(res, { message: 'Dashboards retrieved', data: { items: dashboards } });
}

export async function updateDashboard(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const dashboard = await dashboardService.updateDashboard(id, req.body);

  if (!dashboard) throw new ApiError(404, 'Dashboard not found');

  sendSuccess(res, { message: 'Dashboard updated', data: { dashboard } });
}

export async function deleteDashboard(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await dashboardService.deleteDashboard(id);
  sendSuccess(res, { message: 'Dashboard deleted' });
}

export async function duplicateDashboard(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const userId = req.auth!.userId;

  const dashboard = await dashboardService.duplicateDashboard(id, userId);
  sendSuccess(res, { statusCode: 201, message: 'Dashboard duplicated', data: { dashboard } });
}
