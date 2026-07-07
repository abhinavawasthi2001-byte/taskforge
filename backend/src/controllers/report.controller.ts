import type { Request, Response } from 'express';

import { reportService } from '@/services/report.service';
import { reportRepository } from '@/repositories/report.repository';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createReport(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const report = await reportService.createReport({
    userId,
    ...req.body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Report saved', data: { report } });
}

export async function getReport(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const report = await reportRepository.findById(id);

  if (!report) throw new ApiError(404, 'Report not found');

  sendSuccess(res, { message: 'Report retrieved', data: { report } });
}

export async function listReports(req: Request, res: Response): Promise<void> {
  const { workspaceId, projectId } = req.query as { workspaceId: string; projectId?: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const reports = await reportService.listReports(workspaceId, projectId || null);
  sendSuccess(res, { message: 'Saved reports retrieved', data: { items: reports } });
}

export async function updateReport(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const report = await reportService.updateReport(id, req.body);

  if (!report) throw new ApiError(404, 'Report not found');

  sendSuccess(res, { message: 'Report updated', data: { report } });
}

export async function deleteReport(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await reportService.deleteReport(id);
  sendSuccess(res, { message: 'Report deleted' });
}

export async function scheduleReport(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const schedule = await reportService.scheduleReport({
    userId,
    ...req.body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Report scheduled successfully', data: { schedule } });
}
