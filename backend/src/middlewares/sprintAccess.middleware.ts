import type { Request, Response, NextFunction } from 'express';

import {
  PROJECT_ROLE_PERMISSIONS,
  IMPLICIT_VIEWER_PERMISSIONS,
  type ProjectPermission,
} from '@/constants/projectRoles.constants';
import { sprintRepository } from '@/repositories/sprint.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

export const requireSprintAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const sprintId = req.params.id as string;
  const sprint = await sprintRepository.findById(sprintId);
  if (!sprint) {
    throw new ApiError(404, 'Sprint not found');
  }

  // Verify workspace membership
  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    sprint.workspaceId,
    req.auth.userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, 'Sprint not found');
  }

  // Resolve project membership so permission checks work
  const membership = await projectMemberRepository.findByProjectAndUser(
    sprint.projectId,
    req.auth.userId,
  );

  req.project = {
    id: sprint.projectId.toString(),
    workspaceId: sprint.workspaceId.toString(),
    visibility: 'private',
  };

  if (membership && membership.status !== 'suspended') {
    req.projectMember = {
      id: membership._id.toString(),
      projectId: sprint.projectId.toString(),
      workspaceId: sprint.workspaceId.toString(),
      role: membership.role,
      isFavorite: membership.isFavorite,
      isPinned: membership.isPinned,
    };
  }

  next();
});

export function requireSprintPermission(...permissions: ProjectPermission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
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
