import type { Request, Response } from 'express';

import { projectPriorityService } from '@/services/projectPriority.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireProject(req: Request): NonNullable<Request['project']> {
  if (!req.project) {
    throw new ApiError(500, 'Route is missing requireProjectAccess middleware');
  }
  return req.project;
}

/** GET /api/projects/:id/priorities */
export async function listPriorities(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const priorities = await projectPriorityService.list(project.id);
  sendSuccess(res, { message: 'Priorities fetched', data: { priorities } });
}

/** POST /api/projects/:id/priorities */
export async function createPriority(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const priority = await projectPriorityService.create(project.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Priority created', data: { priority } });
}

/** PATCH /api/projects/:id/priorities/:priorityId */
export async function updatePriority(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const priority = await projectPriorityService.update(
    project.id,
    req.params.priorityId as string,
    req.body,
  );
  sendSuccess(res, { message: 'Priority updated', data: { priority } });
}

/** DELETE /api/projects/:id/priorities/:priorityId */
export async function deletePriority(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  await projectPriorityService.remove(project.id, req.params.priorityId as string);
  sendSuccess(res, { message: 'Priority deleted' });
}
