import type { Request, Response } from 'express';

import { releaseService } from '@/services/release.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

function requireProject(req: Request): NonNullable<Request['project']> {
  if (!req.project) throw new ApiError(500, 'Route is missing project access middleware');
  return req.project;
}

function requireRelease(req: Request): NonNullable<Request['release']> {
  if (!req.release) throw new ApiError(500, 'Route is missing requireReleaseAccess middleware');
  return req.release;
}

/** POST /api/releases */
export async function createRelease(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const release = await releaseService.create(auth.userId, project.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Release created', data: { release } });
}

/** GET /api/releases */
export async function listReleases(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const page = await releaseService.list(project.id, req.validatedQuery as never);
  sendSuccess(res, { message: 'Releases fetched', data: page });
}

/** GET /api/releases/:id */
export async function getRelease(req: Request, res: Response): Promise<void> {
  const release = requireRelease(req);
  const data = await releaseService.getById(release.id);
  sendSuccess(res, { message: 'Release fetched', data });
}

/** PATCH /api/releases/:id */
export async function updateRelease(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const release = requireRelease(req);
  const dto = await releaseService.update(release.id, req.body, auth.userId);
  sendSuccess(res, { message: 'Release updated', data: { release: dto } });
}

/** DELETE /api/releases/:id */
export async function deleteRelease(req: Request, res: Response): Promise<void> {
  const release = requireRelease(req);
  await releaseService.remove(release.id);
  sendSuccess(res, { message: 'Release deleted' });
}

/** GET /api/releases/:id/note */
export async function getReleaseNote(req: Request, res: Response): Promise<void> {
  const release = requireRelease(req);
  const note = await releaseService.getNote(release.id);
  sendSuccess(res, { message: 'Release note fetched', data: { note } });
}

/** PUT /api/releases/:id/note */
export async function upsertReleaseNote(req: Request, res: Response): Promise<void> {
  const release = requireRelease(req);
  const note = await releaseService.upsertNote(release.id, req.body);
  sendSuccess(res, { message: 'Release note saved', data: { note } });
}

/** POST /api/releases/:id/issues */
export async function attachReleaseIssue(req: Request, res: Response): Promise<void> {
  const release = requireRelease(req);
  await releaseService.attachIssue(release.id, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Issue attached to release' });
}

/** DELETE /api/releases/:id/issues/:issueId */
export async function detachReleaseIssue(req: Request, res: Response): Promise<void> {
  const release = requireRelease(req);
  await releaseService.detachIssue(release.id, req.params.issueId as string);
  sendSuccess(res, { message: 'Issue detached from release' });
}
