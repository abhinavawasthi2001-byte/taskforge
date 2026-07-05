import type { Request, Response } from 'express';

import type { ProjectSort } from '@/repositories/project.repository';
import { projectRepository } from '@/repositories/project.repository';
import { projectService, type ProjectListFilter } from '@/services/project.service';
import { storageService } from '@/services/storage.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import { toProjectDto } from '@/utils/projectMapper.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

function requireProject(req: Request): NonNullable<Request['project']> {
  if (!req.project) {
    throw new ApiError(500, 'Route is missing requireProjectAccess middleware');
  }
  return req.project;
}

function memberState(req: Request): { isFavorite: boolean; isPinned: boolean } {
  return {
    isFavorite: req.projectMember?.isFavorite ?? false,
    isPinned: req.projectMember?.isPinned ?? false,
  };
}

/** POST /api/projects */
export async function createProject(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = await projectService.create(auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Project created', data: { project } });
}

/** GET /api/projects */
export async function listProjects(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = (req.validatedQuery ?? {}) as {
    workspaceId: string;
    cursor?: string;
    limit?: number;
    filter?: ProjectListFilter;
    sort?: ProjectSort;
    search?: string;
  };

  const page = await projectService.listForUser(auth.userId, query.workspaceId, query);
  sendSuccess(res, { message: 'Projects fetched', data: page });
}

/** GET /api/projects/:id */
export async function getProject(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const dto = await projectService.getById(
    project.id,
    req.projectMember?.role ?? null,
    memberState(req),
  );
  sendSuccess(res, { message: 'Project fetched', data: { project: dto } });
}

/** PATCH /api/projects/:id */
export async function updateProject(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const dto = await projectService.update(
    project.id,
    req.body,
    req.projectMember?.role ?? null,
    memberState(req),
  );
  sendSuccess(res, { message: 'Project updated', data: { project: dto } });
}

/** GET /api/projects/:id/settings — same shape as GET /:id; see docs/phase-4-projects.md. */
export const getProjectSettings = getProject;

/** PATCH /api/projects/:id/settings — same handler as PATCH /:id. */
export const updateProjectSettings = updateProject;

/** DELETE /api/projects/:id */
export async function deleteProject(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  await projectService.remove(project.id);
  sendSuccess(res, { message: 'Project deleted' });
}

/** POST /api/projects/:id/archive */
export async function archiveProject(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const dto = await projectService.archive(project.id, auth.userId);
  sendSuccess(res, { message: 'Project archived', data: { project: dto } });
}

/** POST /api/projects/:id/restore */
export async function restoreProject(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const dto = await projectService.restore(project.id, auth.userId);
  sendSuccess(res, { message: 'Project restored', data: { project: dto } });
}

/** POST /api/projects/:id/duplicate */
export async function duplicateProject(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const dto = await projectService.duplicate(project.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Project duplicated', data: { project: dto } });
}

/** POST /api/projects/:id/favorite */
export async function favoriteProject(req: Request, res: Response): Promise<void> {
  if (!req.projectMember) {
    throw new ApiError(403, 'You must be a project member to favorite it');
  }
  const result = await projectService.toggleFavorite(req.projectMember.id);
  sendSuccess(res, { message: 'Favorite updated', data: result });
}

/** POST /api/projects/:id/pin */
export async function pinProject(req: Request, res: Response): Promise<void> {
  if (!req.projectMember) {
    throw new ApiError(403, 'You must be a project member to pin it');
  }
  const result = await projectService.togglePin(req.projectMember.id);
  sendSuccess(res, { message: 'Pin updated', data: result });
}

/** GET /api/projects/:id/dashboard */
export async function getProjectDashboard(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const dashboard = await projectService.getDashboard(
    project.id,
    req.projectMember?.role ?? null,
    memberState(req),
  );
  sendSuccess(res, { message: 'Dashboard fetched', data: { dashboard } });
}

/** GET /api/projects/:id/activity */
export async function getProjectActivity(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const query = (req.validatedQuery ?? {}) as { limit?: number };
  const activity = await projectService.getRecentActivity(project.id, query.limit ?? 10);
  sendSuccess(res, { message: 'Activity fetched', data: { activity } });
}

/** POST /api/projects/:id/icon */
export async function uploadProjectIcon(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const existing = await projectRepository.findById(project.id);
  if (!existing) {
    throw new ApiError(404, 'Project not found');
  }

  const stored = await storageService.saveProjectIcon(req.file.buffer, req.file.mimetype);
  if (existing.iconStorageKey) {
    await storageService.deleteProjectIcon(existing.iconStorageKey).catch(() => undefined);
  }

  const updated = await projectRepository.updateById(project.id, {
    iconUrl: stored.url,
    iconStorageKey: stored.storageKey,
  });
  sendSuccess(res, {
    message: 'Icon updated',
    data: { project: toProjectDto(updated!, req.projectMember?.role ?? null, memberState(req)) },
  });
}

/** DELETE /api/projects/:id/icon */
export async function deleteProjectIcon(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const existing = await projectRepository.findById(project.id);
  if (!existing) {
    throw new ApiError(404, 'Project not found');
  }

  if (existing.iconStorageKey) {
    await storageService.deleteProjectIcon(existing.iconStorageKey).catch(() => undefined);
  }

  const updated = await projectRepository.updateById(project.id, {
    iconUrl: null,
    iconStorageKey: null,
  });
  sendSuccess(res, {
    message: 'Icon removed',
    data: { project: toProjectDto(updated!, req.projectMember?.role ?? null, memberState(req)) },
  });
}

/** POST /api/projects/:id/cover */
export async function uploadProjectCover(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const existing = await projectRepository.findById(project.id);
  if (!existing) {
    throw new ApiError(404, 'Project not found');
  }

  const stored = await storageService.saveProjectCover(req.file.buffer, req.file.mimetype);
  if (existing.coverImageStorageKey) {
    await storageService.deleteProjectCover(existing.coverImageStorageKey).catch(() => undefined);
  }

  const updated = await projectRepository.updateById(project.id, {
    coverImageUrl: stored.url,
    coverImageStorageKey: stored.storageKey,
  });
  sendSuccess(res, {
    message: 'Cover image updated',
    data: { project: toProjectDto(updated!, req.projectMember?.role ?? null, memberState(req)) },
  });
}

/** DELETE /api/projects/:id/cover */
export async function deleteProjectCover(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const existing = await projectRepository.findById(project.id);
  if (!existing) {
    throw new ApiError(404, 'Project not found');
  }

  if (existing.coverImageStorageKey) {
    await storageService.deleteProjectCover(existing.coverImageStorageKey).catch(() => undefined);
  }

  const updated = await projectRepository.updateById(project.id, {
    coverImageUrl: null,
    coverImageStorageKey: null,
  });
  sendSuccess(res, {
    message: 'Cover image removed',
    data: { project: toProjectDto(updated!, req.projectMember?.role ?? null, memberState(req)) },
  });
}
