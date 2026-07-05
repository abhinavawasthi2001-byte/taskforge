import type { NextFunction, Request, Response } from 'express';

import {
  IMPLICIT_VIEWER_PERMISSIONS,
  PROJECT_ROLE_PERMISSIONS,
  type ProjectPermission,
  type ProjectRole,
} from '@/constants/projectRoles.constants';
import { WORKSPACE_ROLE_PERMISSIONS } from '@/constants/workspaceRoles.constants';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

/**
 * Loads the project named by `:id`, confirms the caller belongs to its
 * parent workspace, then resolves project-level access by visibility:
 *
 *  - `private`: requires an explicit, active `ProjectMember` row.
 *  - `public`/`internal`: any active workspace member can view — with or
 *    without an explicit `ProjectMember` row. Callers without one get
 *    `req.projectMember === undefined` and fall back to
 *    `IMPLICIT_VIEWER_PERMISSIONS` in `requireProjectPermission` below.
 *
 * Returns 404 for a nonexistent project, for a caller outside the
 * project's workspace, and for a private project the caller isn't an
 * explicit member of — the same non-disclosure reasoning as
 * `requireWorkspaceMember` (Phase 3). A permission gap on a project the
 * caller CAN already see is a genuine 403 instead, since at that point
 * they know it exists.
 */
export const requireProjectAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const projectId = req.params.id as string;
  const project = await projectRepository.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    project.workspaceId,
    req.auth.userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, 'Project not found');
  }

  const membership = await projectMemberRepository.findByProjectAndUser(
    project._id,
    req.auth.userId,
  );

  if (project.visibility === 'private' && (!membership || membership.status === 'suspended')) {
    throw new ApiError(404, 'Project not found');
  }
  if (membership && membership.status === 'suspended') {
    throw new ApiError(403, 'Your access to this project has been suspended');
  }

  req.project = {
    id: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    visibility: project.visibility,
  };

  if (membership) {
    req.projectMember = {
      id: membership._id.toString(),
      projectId: project._id.toString(),
      workspaceId: project.workspaceId.toString(),
      role: membership.role,
      isFavorite: membership.isFavorite,
      isPinned: membership.isPinned,
    };
  }

  next();
});

/** Exact-role gate — always requires an explicit membership row (implicit viewers have no role). Mount after `requireProjectAccess`. */
export function requireProjectRole(...allowedRoles: ProjectRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.projectMember || !allowedRoles.includes(req.projectMember.role)) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}

/** Permission gate — preferred over role checks for feature routes. Mount after `requireProjectAccess`. */
export function requireProjectPermission(...permissions: ProjectPermission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.project) {
      next(new ApiError(500, 'requireProjectPermission used without requireProjectAccess'));
      return;
    }

    const granted = req.projectMember
      ? PROJECT_ROLE_PERMISSIONS[req.projectMember.role]
      : IMPLICIT_VIEWER_PERMISSIONS;
    const missing = permissions.filter((permission) => !granted.includes(permission));

    if (missing.length > 0) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
}

/**
 * For `POST /api/projects`, which has no project yet and takes its
 * `workspaceId` from the body (the endpoint list is flat — `/api/projects`,
 * not nested under `/api/workspaces/:id`). Requires the caller to belong
 * to that workspace and hold its `project:manage` WORKSPACE permission
 * (Phase 3's permission model already reserved this slot). Attaches
 * `req.workspaceMember` exactly like Phase 3's own `requireWorkspaceMember`
 * does, so downstream code reads the same field regardless of which
 * middleware set it.
 */
export const requireWorkspaceMemberForProjectCreate = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const workspaceId = (req.body as { workspaceId?: string } | undefined)?.workspaceId;
  if (!workspaceId) {
    throw new ApiError(422, 'workspaceId is required');
  }

  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(
    workspaceId,
    req.auth.userId,
  );
  if (!membership || membership.status === 'suspended') {
    throw new ApiError(404, 'Workspace not found');
  }

  if (!WORKSPACE_ROLE_PERMISSIONS[membership.role].includes('project:manage')) {
    throw new ApiError(403, 'You do not have permission to create projects in this workspace');
  }

  req.workspaceMember = {
    id: membership._id.toString(),
    workspaceId: membership.workspaceId.toString(),
    role: membership.role,
  };

  next();
});

/** For `GET /api/projects`, which takes its `workspaceId` from the query string. Any active workspace member may list. */
export const requireWorkspaceMemberForProjectList = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const workspaceId = (req.validatedQuery as { workspaceId?: string } | undefined)?.workspaceId;
  if (!workspaceId) {
    throw new ApiError(422, 'workspaceId is required');
  }

  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(
    workspaceId,
    req.auth.userId,
  );
  if (!membership || membership.status === 'suspended') {
    throw new ApiError(404, 'Workspace not found');
  }

  req.workspaceMember = {
    id: membership._id.toString(),
    workspaceId: membership.workspaceId.toString(),
    role: membership.role,
  };

  next();
});
