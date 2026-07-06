import type { Request, Response, NextFunction } from 'express';

import {
  PROJECT_ROLE_PERMISSIONS,
  IMPLICIT_VIEWER_PERMISSIONS,
  type ProjectPermission,
} from '@/constants/projectRoles.constants';
import { boardRepository } from '@/repositories/board.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

/**
 * Loads the board named by `:id`, validates that the caller is a member
 * of the board's parent workspace, and attaches `req.board` for downstream
 * controllers. Also resolves project membership so that `requireProjectPermission`
 * guards on board routes work without a separate project middleware.
 *
 * Mirrors the pattern of `requireProjectAccess` from Phase 4.
 */
export const requireBoardAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const boardId = req.params.id as string;
  const board = await boardRepository.findById(boardId);
  if (!board) {
    throw new ApiError(404, 'Board not found');
  }

  // Verify workspace membership
  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    board.workspaceId,
    req.auth.userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, 'Board not found');
  }

  // Resolve project membership so permission checks work
  const membership = await projectMemberRepository.findByProjectAndUser(
    board.projectId,
    req.auth.userId,
  );

  // Private board on a private project: require explicit membership
  if (!membership || membership.status === 'suspended') {
    if (board.visibility === 'private') {
      throw new ApiError(404, 'Board not found');
    }
  }

  req.board = board;

  if (membership && membership.status !== 'suspended') {
    req.projectMember = {
      id: membership._id.toString(),
      projectId: board.projectId.toString(),
      workspaceId: board.workspaceId.toString(),
      role: membership.role,
      isFavorite: membership.isFavorite,
      isPinned: membership.isPinned,
    };
  }

  req.project = {
    id: board.projectId.toString(),
    workspaceId: board.workspaceId.toString(),
    visibility: 'private', // conservative fallback — permission check uses projectMember
  };

  next();
});

/**
 * Permission gate for board routes. Reuses project-level permissions because
 * boards live within projects and share the same role hierarchy.
 * Must be mounted after `requireBoardAccess`.
 */
export function requireBoardPermission(...permissions: ProjectPermission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.board) {
      next(new ApiError(500, 'requireBoardPermission used without requireBoardAccess'));
      return;
    }

    const granted = req.projectMember
      ? PROJECT_ROLE_PERMISSIONS[req.projectMember.role]
      : IMPLICIT_VIEWER_PERMISSIONS;

    const missing = permissions.filter((p) => !granted.includes(p));
    if (missing.length > 0) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
