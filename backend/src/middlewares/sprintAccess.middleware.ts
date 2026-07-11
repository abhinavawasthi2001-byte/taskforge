import type { Request } from 'express';

import type { IBoard } from '@/models/board.model';
import type { IProject } from '@/models/project.model';
import type { IProjectMember } from '@/models/projectMember.model';
import { boardRepository } from '@/repositories/board.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { sprintGoalRepository } from '@/repositories/sprintGoal.repository';
import { sprintRepository } from '@/repositories/sprint.repository';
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

/** A sprint is exactly as visible as the board it belongs to — same non-disclosure posture `boardAccess.middleware.ts#assertBoardVisibility` uses for a `private` board. */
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

/** Mount on every `/:id` sprint route. */
export const requireSprintAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const sprint = await sprintRepository.findById(req.params.id as string);
  if (!sprint) throw new ApiError(404, 'Sprint not found');

  const board = await boardRepository.findById(sprint.boardId);
  if (!board) throw new ApiError(404, 'Sprint not found');

  const project = await projectRepository.findById(sprint.projectId);
  if (!project) throw new ApiError(404, 'Sprint not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Sprint not found');
  assertBoardVisibility(board, req.auth.userId, 'Sprint not found');
  attachContext(req, project, membership, board);
  req.sprint = {
    id: sprint._id.toString(),
    boardId: board._id.toString(),
    projectId: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
  };

  next();
});

/** For `POST /api/sprints`, which takes `boardId` from the body (no sprint exists yet). */
export const requireBoardAccessForSprintCreate = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const boardId = (req.body as { boardId?: string } | undefined)?.boardId;
  if (!boardId) throw new ApiError(422, 'boardId is required');

  const board = await boardRepository.findById(boardId);
  if (!board) throw new ApiError(404, 'Board not found');

  const project = await projectRepository.findById(board.projectId);
  if (!project) throw new ApiError(404, 'Board not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Board not found');
  assertBoardVisibility(board, req.auth.userId, 'Board not found');
  attachContext(req, project, membership, board);

  next();
});

/** For `GET /api/sprints`, which takes `boardId` from the (validated) query string. */
export const requireBoardAccessForSprintList = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const boardId = (req.validatedQuery as { boardId?: string } | undefined)?.boardId;
  if (!boardId) throw new ApiError(422, 'boardId is required');

  const board = await boardRepository.findById(boardId);
  if (!board) throw new ApiError(404, 'Board not found');

  const project = await projectRepository.findById(board.projectId);
  if (!project) throw new ApiError(404, 'Board not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Board not found');
  assertBoardVisibility(board, req.auth.userId, 'Board not found');
  attachContext(req, project, membership, board);

  next();
});

/** Mount on flat `/goals/:id` routes (under `/api/sprints`) — resolves the owning sprint/board/project starting from the goal, mirroring `boardAccess.middleware.ts#requireColumnAccess`'s `/columns/:id`. */
export const requireSprintGoalAccess = asyncHandler(async (req, _res, next) => {
  if (!req.auth) throw new ApiError(401, 'Authentication required');

  const goal = await sprintGoalRepository.findById(req.params.id as string);
  if (!goal) throw new ApiError(404, 'Goal not found');
  const sprint = await sprintRepository.findById(goal.sprintId);
  if (!sprint) throw new ApiError(404, 'Goal not found');
  const board = await boardRepository.findById(sprint.boardId);
  if (!board) throw new ApiError(404, 'Goal not found');
  const project = await projectRepository.findById(sprint.projectId);
  if (!project) throw new ApiError(404, 'Goal not found');

  const membership = await resolveProjectAccess(project, req.auth.userId, 'Goal not found');
  assertBoardVisibility(board, req.auth.userId, 'Goal not found');
  attachContext(req, project, membership, board);
  req.sprint = {
    id: sprint._id.toString(),
    boardId: board._id.toString(),
    projectId: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
  };

  next();
});
