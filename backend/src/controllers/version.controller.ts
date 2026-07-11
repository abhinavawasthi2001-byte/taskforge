import type { Request, Response } from 'express';

import { versionService } from '@/services/version.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireProject(req: Request): NonNullable<Request['project']> {
  if (!req.project) {
    throw new ApiError(500, 'Route is missing requireProjectAccess middleware');
  }
  return req.project;
}

/** GET /api/projects/:id/versions */
export async function listVersions(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const versions = await versionService.list(project.id);
  sendSuccess(res, { message: 'Versions fetched', data: { versions } });
}

/** POST /api/projects/:id/versions */
export async function createVersion(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const version = await versionService.create(project.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Version created', data: { version } });
}

/** PATCH /api/projects/:id/versions/:versionId */
export async function updateVersion(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const version = await versionService.update(
    project.id,
    req.params.versionId as string,
    req.body,
  );
  sendSuccess(res, { message: 'Version updated', data: { version } });
}

/** DELETE /api/projects/:id/versions/:versionId */
export async function deleteVersion(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  await versionService.remove(project.id, req.params.versionId as string);
  sendSuccess(res, { message: 'Version deleted' });
}
