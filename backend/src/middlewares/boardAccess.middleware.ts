import type { Request } from 'express';

import type { IProject } from '@/models/project.model';
import type { IProjectMember } from '@/models/projectMember.model';
import { boardColumnRepository } from '@/repositories/boardColumn.repository';
import { boardFilterRepository } from '@/repositories/boardFilter.repository';
import { boardRepository } from '@/repositories/board.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';
import type { IBoard } from '@/models/board.model';

/**
 * Same visibility-tiered resolution `issueAccess.middleware.ts` duplicates
 * from `projectAccess.middleware.ts` (see that file's doc comment for why
 * this small duplication — rather than a shared helper — is the
 * established convention once a resource's routes are flat instead of
 * nested under `/projects/:id`).
 */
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

/** A `visibility: 'private'` board is additionally gated to its owner only — every other project member (even ones who could otherwise see the project) gets a 404, matching the non-disclosure convention used everywhere else in this app. */
function assertBoardVisibility(board: IBoard, userId: string, notFoundMessage: string): void {
  if (board.visibility === 'private' && board.ownerId.toString() !== userId) {
    throw new ApiError(404, notFoundMessage);
  }
}

function attachContext(
  req: Request,
  project: IProject,
  membership: IProjectMember | null,
  board: IBoard,
): void {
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
  req.board = {
    id: board._id.toString(),
    projectId: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    ownerId: board.ownerId.toString(),
    visibility: board.visibility,
  };
}

/** Mount on every `/:id` board route. */
export const requireBoardAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const board = await boardRepository.findById(req.params.id as string);
  if (!board) {
    throw new ApiError(404, 'Board not found');
  }

  const project = await projectRepository.findById(board.projectId);
  if (!project) {
    throw new ApiError(404, 'Board not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Board not found');
  assertBoardVisibility(board, req.auth.userId, 'Board not found');
  attachContext(req, project, membership, board);

  next();
});

/** For `POST /api/boards`, which takes `projectId` from the body (no board exists yet). */
export const requireProjectAccessForBoardCreate = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const projectId = (req.body as { projectId?: string } | undefined)?.projectId;
  if (!projectId) {
    throw new ApiError(422, 'projectId is required');
  }

  const project = await projectRepository.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Project not found');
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

/** For `GET /api/boards`, which takes `projectId` from the (validated) query string. */
export const requireProjectAccessForBoardList = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const projectId = (req.validatedQuery as { projectId?: string } | undefined)?.projectId;
  if (!projectId) {
    throw new ApiError(422, 'projectId is required');
  }

  const project = await projectRepository.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Project not found');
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

/** Mount on flat `/columns/:id` routes — resolves the owning board/project starting from the column, mirroring `issueAccess.middleware.ts#requireChecklistAccess`. */
export const requireColumnAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const column = await boardColumnRepository.findById(req.params.id as string);
  if (!column) {
    throw new ApiError(404, 'Column not found');
  }
  const board = await boardRepository.findById(column.boardId);
  if (!board) {
    throw new ApiError(404, 'Column not found');
  }
  const project = await projectRepository.findById(board.projectId);
  if (!project) {
    throw new ApiError(404, 'Column not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Column not found');
  assertBoardVisibility(board, req.auth.userId, 'Column not found');
  attachContext(req, project, membership, board);

  next();
});

/** Mount on flat `/filters/:id` routes. */
export const requireBoardFilterAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }

  const filter = await boardFilterRepository.findById(req.params.id as string);
  if (!filter) {
    throw new ApiError(404, 'Filter not found');
  }
  const board = await boardRepository.findById(filter.boardId);
  if (!board) {
    throw new ApiError(404, 'Filter not found');
  }
  const project = await projectRepository.findById(board.projectId);
  if (!project) {
    throw new ApiError(404, 'Filter not found');
  }

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Filter not found');
  assertBoardVisibility(board, req.auth.userId, 'Filter not found');
  attachContext(req, project, membership, board);

  if (filter.userId.toString() !== req.auth.userId && !filter.isShared) {
    throw new ApiError(404, 'Filter not found');
  }

  next();
});
