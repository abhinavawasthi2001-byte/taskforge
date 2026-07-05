import type { NextFunction, Request, Response } from 'express';

import {
  WORKSPACE_ROLE_PERMISSIONS,
  type WorkspacePermission,
  type WorkspaceRole,
} from '@/constants/workspaceRoles.constants';
import { workspaceInvitationRepository } from '@/repositories/workspaceInvitation.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { workspaceRepository } from '@/repositories/workspace.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

/** Existing routes use `:id`; future nested resources will likely use `:workspaceId`. */
function extractWorkspaceId(req: Request): string {
  return (req.params.workspaceId ?? req.params.id) as string;
}

/**
 * Requires the caller to be an active member of the workspace named in
 * the route params. Mount after `authenticate`. Attaches
 * `req.workspaceMember` for downstream role/permission checks and for
 * controllers that need to know "which membership is this request
 * acting as."
 *
 * Returns 404 (not 403) for both "workspace doesn't exist" and "caller
 * isn't a member" — a private workspace's existence shouldn't be
 * distinguishable from it simply not existing.
 */
export const requireWorkspaceMember = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const workspaceId = extractWorkspaceId(req);
  const workspace = await workspaceRepository.findById(workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found');
  }

  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(
    workspaceId,
    req.auth.userId,
  );
  if (!membership) {
    throw new ApiError(404, 'Workspace not found');
  }

  if (membership.status === 'suspended') {
    throw new ApiError(403, 'Your access to this workspace has been suspended');
  }

  req.workspaceMember = {
    id: membership._id.toString(),
    workspaceId: membership.workspaceId.toString(),
    role: membership.role,
  };

  next();
});

/**
 * For the two admin-initiated invitation routes whose path (matching the
 * spec exactly) is `/workspaces/invitations/:id`, with no workspace id
 * segment — this loads the invitation first to discover its
 * `workspaceId`, then applies the same membership check
 * `requireWorkspaceMember` does, so cancel/resend get identical security
 * to every other workspace-scoped route. Attaches `req.loadedInvitation`
 * so the controller doesn't re-fetch it.
 */
export const requireWorkspaceMemberViaInvitation = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const invitation = await workspaceInvitationRepository.findById(req.params.id as string);
  if (!invitation) {
    throw new ApiError(404, 'Invitation not found');
  }

  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(
    invitation.workspaceId,
    req.auth.userId,
  );
  if (!membership || membership.status === 'suspended') {
    throw new ApiError(404, 'Invitation not found');
  }

  req.workspaceMember = {
    id: membership._id.toString(),
    workspaceId: membership.workspaceId.toString(),
    role: membership.role,
  };
  req.loadedInvitation = invitation;

  next();
});

/** Exact-role gate. Mount after `requireWorkspaceMember`. */
export function requireWorkspaceRole(...allowedRoles: WorkspaceRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.workspaceMember) {
      next(new ApiError(500, 'requireWorkspaceRole used without requireWorkspaceMember'));
      return;
    }

    if (!allowedRoles.includes(req.workspaceMember.role)) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}

/** Permission gate — preferred over role checks for feature routes. Mount after `requireWorkspaceMember`. */
export function requireWorkspacePermission(...permissions: WorkspacePermission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.workspaceMember) {
      next(new ApiError(500, 'requireWorkspacePermission used without requireWorkspaceMember'));
      return;
    }

    const granted = WORKSPACE_ROLE_PERMISSIONS[req.workspaceMember.role];
    const missing = permissions.filter((permission) => !granted.includes(permission));

    if (missing.length > 0) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
