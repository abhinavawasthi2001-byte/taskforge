import type { Request } from 'express';

import type { IProject } from '@/models/project.model';
import type { IProjectMember } from '@/models/projectMember.model';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { releaseRepository } from '@/repositories/release.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

/** Same visibility-tiered resolution duplicated from `boardAccess.middleware.ts` — see that file's doc comment for why. */
async function resolveProjectAccess(
  project: IProject,
  userId: string,
  notFoundMessage: string,
): Promise<IProjectMember | null> {
  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    project.workspaceId,
    userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') {
    throw new ApiError(404, notFoundMessage);
  }

  const membership = await projectMemberRepository.findByProjectAndUser(project._id, userId);

  if (project.visibility === 'private' && (!membership || membership.status === 'suspended')) {
    throw new ApiError(404, notFoundMessage);
  }
  if (membership && membership.status === 'suspended') {
    throw new ApiError(403, 'Your access to this project has been suspended');
  }

  return membership;
}

function attachProjectContext(req: Request, project: IProject, membership: IProjectMember | null): void {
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
}

/** Mount on every `/:id` release route. Releases have no `visibility` of their own — a release is exactly as visible as its owning project. */
export const requireReleaseAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const release = await releaseRepository.findById(req.params.id as string);
  if (!release) throw new ApiError(404, 'Release not found');

  const project = await projectRepository.findById(release.projectId);
  if (!project) throw new ApiError(404, 'Release not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Release not found');
  attachProjectContext(req, project, membership);
  req.release = {
    id: release._id.toString(),
    projectId: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
  };

  next();
});

/** For `POST /api/releases`, which takes `projectId` from the body (no release exists yet). */
export const requireProjectAccessForReleaseCreate = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const projectId = (req.body as { projectId?: string } | undefined)?.projectId;
  if (!projectId) throw new ApiError(422, 'projectId is required');

  const project = await projectRepository.findById(projectId);
  if (!project) throw new ApiError(404, 'Project not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Project not found');
  attachProjectContext(req, project, membership);

  next();
});

/** For `GET /api/releases`, which takes `projectId` from the (validated) query string. */
export const requireProjectAccessForReleaseList = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const projectId = (req.validatedQuery as { projectId?: string } | undefined)?.projectId;
  if (!projectId) throw new ApiError(422, 'projectId is required');

  const project = await projectRepository.findById(projectId);
  if (!project) throw new ApiError(404, 'Project not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Project not found');
  attachProjectContext(req, project, membership);

  next();
});
