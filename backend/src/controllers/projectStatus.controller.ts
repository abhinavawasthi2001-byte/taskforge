import type { Request, Response } from 'express';

import { projectStatusService } from '@/services/projectStatus.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireProject(req: Request): NonNullable<Request['project']> {
  if (!req.project) {
    throw new ApiError(500, 'Route is missing requireProjectAccess middleware');
  }
  return req.project;
}

/** GET /api/projects/:id/statuses */
export async function listStatuses(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const statuses = await projectStatusService.list(project.id);
  sendSuccess(res, { message: 'Statuses fetched', data: { statuses } });
}

/** POST /api/projects/:id/statuses */
export async function createStatus(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const status = await projectStatusService.create(project.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Status created', data: { status } });
}

/** PATCH /api/projects/:id/statuses/:statusId */
export async function updateStatus(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const status = await projectStatusService.update(
    project.id,
    req.params.statusId as string,
    req.body,
  );
  sendSuccess(res, { message: 'Status updated', data: { status } });
}

/** DELETE /api/projects/:id/statuses/:statusId */
export async function deleteStatus(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  await projectStatusService.remove(project.id, req.params.statusId as string);
  sendSuccess(res, { message: 'Status deleted' });
}
