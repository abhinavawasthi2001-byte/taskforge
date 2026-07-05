import type { Request, Response } from 'express';

import { projectLabelService } from '@/services/projectLabel.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireProject(req: Request): NonNullable<Request['project']> {
  if (!req.project) {
    throw new ApiError(500, 'Route is missing requireProjectAccess middleware');
  }
  return req.project;
}

/** GET /api/projects/:id/labels */
export async function listLabels(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const labels = await projectLabelService.list(project.id);
  sendSuccess(res, { message: 'Labels fetched', data: { labels } });
}

/** POST /api/projects/:id/labels */
export async function createLabel(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const label = await projectLabelService.create(project.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Label created', data: { label } });
}

/** PATCH /api/projects/:id/labels/:labelId */
export async function updateLabel(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const label = await projectLabelService.update(
    project.id,
    req.params.labelId as string,
    req.body,
  );
  sendSuccess(res, { message: 'Label updated', data: { label } });
}

/** DELETE /api/projects/:id/labels/:labelId */
export async function deleteLabel(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  await projectLabelService.remove(project.id, req.params.labelId as string);
  sendSuccess(res, { message: 'Label deleted' });
}
