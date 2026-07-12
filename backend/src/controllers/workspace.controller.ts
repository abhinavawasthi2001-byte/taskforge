import type { Request, Response } from 'express';

import { workspaceService } from '@/services/workspace.service';
import { storageService } from '@/services/storage.service';
import { workspaceRepository } from '@/repositories/workspace.repository';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import { toWorkspaceDto } from '@/utils/workspaceMapper.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

function requireWorkspaceMember(req: Request): NonNullable<Request['workspaceMember']> {
  if (!req.workspaceMember) {
    throw new ApiError(500, 'Route is missing requireWorkspaceMember middleware');
  }
  return req.workspaceMember;
}

/** POST /api/workspaces */
export async function createWorkspace(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const workspace = await workspaceService.create(auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Workspace created', data: { workspace } });
}

/** GET /api/workspaces */
export async function listWorkspaces(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = (req.validatedQuery ?? {}) as {
    cursor?: string;
    limit?: number;
    filter?: 'active' | 'archived' | 'owned' | 'joined';
    search?: string;
  };

  const page = await workspaceService.listForUser(auth.userId, query);
  sendSuccess(res, { message: 'Workspaces fetched', data: page });
}

/** GET /api/workspaces/:id */
export async function getWorkspace(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const workspace = await workspaceService.getById(member.workspaceId, member.role);
  sendSuccess(res, { message: 'Workspace fetched', data: { workspace } });
}

/** PATCH /api/workspaces/:id */
export async function updateWorkspace(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const workspace = await workspaceService.update(
    member.workspaceId,
    req.body,
    member.role,
    req.auth?.userId,
  );
  sendSuccess(res, { message: 'Workspace updated', data: { workspace } });
}

/** DELETE /api/workspaces/:id */
export async function deleteWorkspace(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  await workspaceService.remove(member.workspaceId);
  sendSuccess(res, { message: 'Workspace deleted' });
}

/** POST /api/workspaces/:id/archive */
export async function archiveWorkspace(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const workspace = await workspaceService.archive(member.workspaceId, auth.userId);
  sendSuccess(res, { message: 'Workspace archived', data: { workspace } });
}

/** POST /api/workspaces/:id/restore */
export async function restoreWorkspace(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const workspace = await workspaceService.restore(member.workspaceId, auth.userId);
  sendSuccess(res, { message: 'Workspace restored', data: { workspace } });
}

/** GET /api/workspaces/:id/statistics */
export async function getWorkspaceStatistics(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const statistics = await workspaceService.getStatistics(member.workspaceId);
  sendSuccess(res, { message: 'Statistics fetched', data: { statistics } });
}

/** GET /api/workspaces/:id/activity */
export async function getWorkspaceActivity(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const query = (req.validatedQuery ?? {}) as { limit?: number };
  const activity = await workspaceService.getRecentActivity(member.workspaceId, query.limit ?? 10);
  sendSuccess(res, { message: 'Activity fetched', data: { activity } });
}

/** POST /api/workspaces/:id/logo */
export async function uploadWorkspaceLogo(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const existing = await workspaceRepository.findById(member.workspaceId);
  if (!existing) {
    throw new ApiError(404, 'Workspace not found');
  }

  const stored = await storageService.saveWorkspaceLogo(req.file.buffer, req.file.mimetype);
  if (existing.logoStorageKey) {
    await storageService.deleteWorkspaceLogo(existing.logoStorageKey).catch(() => undefined);
  }

  const workspace = await workspaceRepository.updateById(member.workspaceId, {
    logoUrl: stored.url,
    logoStorageKey: stored.storageKey,
  });
  sendSuccess(res, {
    message: 'Logo updated',
    data: { workspace: toWorkspaceDto(workspace!, member.role) },
  });
}

/** DELETE /api/workspaces/:id/logo */
export async function deleteWorkspaceLogo(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const existing = await workspaceRepository.findById(member.workspaceId);
  if (!existing) {
    throw new ApiError(404, 'Workspace not found');
  }

  if (existing.logoStorageKey) {
    await storageService.deleteWorkspaceLogo(existing.logoStorageKey).catch(() => undefined);
  }

  const workspace = await workspaceRepository.updateById(member.workspaceId, {
    logoUrl: null,
    logoStorageKey: null,
  });
  sendSuccess(res, {
    message: 'Logo removed',
    data: { workspace: toWorkspaceDto(workspace!, member.role) },
  });
}

/** POST /api/workspaces/:id/cover */
export async function uploadWorkspaceCover(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const existing = await workspaceRepository.findById(member.workspaceId);
  if (!existing) {
    throw new ApiError(404, 'Workspace not found');
  }

  const stored = await storageService.saveWorkspaceCover(req.file.buffer, req.file.mimetype);
  if (existing.coverImageStorageKey) {
    await storageService.deleteWorkspaceCover(existing.coverImageStorageKey).catch(() => undefined);
  }

  const workspace = await workspaceRepository.updateById(member.workspaceId, {
    coverImageUrl: stored.url,
    coverImageStorageKey: stored.storageKey,
  });
  sendSuccess(res, {
    message: 'Cover image updated',
    data: { workspace: toWorkspaceDto(workspace!, member.role) },
  });
}

/** DELETE /api/workspaces/:id/cover */
export async function deleteWorkspaceCover(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const existing = await workspaceRepository.findById(member.workspaceId);
  if (!existing) {
    throw new ApiError(404, 'Workspace not found');
  }

  if (existing.coverImageStorageKey) {
    await storageService.deleteWorkspaceCover(existing.coverImageStorageKey).catch(() => undefined);
  }

  const workspace = await workspaceRepository.updateById(member.workspaceId, {
    coverImageUrl: null,
    coverImageStorageKey: null,
  });
  sendSuccess(res, {
    message: 'Cover image removed',
    data: { workspace: toWorkspaceDto(workspace!, member.role) },
  });
}
