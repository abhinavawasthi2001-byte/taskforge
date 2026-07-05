import type { Request, Response } from 'express';

import { projectMemberService } from '@/services/projectMember.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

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

function requireProjectMember(req: Request): NonNullable<Request['projectMember']> {
  if (!req.projectMember) {
    throw new ApiError(500, 'Route is missing an explicit-membership requirement');
  }
  return req.projectMember;
}

/** GET /api/projects/:id/members */
export async function listMembers(req: Request, res: Response): Promise<void> {
  const project = requireProject(req);
  const query = (req.validatedQuery ?? {}) as { cursor?: string; limit?: number; search?: string };
  const page = await projectMemberService.list(project.id, query);
  sendSuccess(res, { message: 'Members fetched', data: page });
}

/** POST /api/projects/:id/members */
export async function addMember(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const member = await projectMemberService.add(project.id, auth.userId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Member added', data: { member } });
}

/** PATCH /api/projects/:id/members/:memberId */
export async function updateMember(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const member = requireProjectMember(req);
  const updated = await projectMemberService.update(
    project.id,
    req.params.memberId as string,
    { id: member.id, userId: auth.userId, role: member.role },
    req.body,
  );
  sendSuccess(res, { message: 'Member updated', data: { member: updated } });
}

/** DELETE /api/projects/:id/members/:memberId */
export async function removeMember(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const member = requireProjectMember(req);
  await projectMemberService.remove(project.id, req.params.memberId as string, {
    id: member.id,
    userId: auth.userId,
    role: member.role,
  });
  sendSuccess(res, { message: 'Member removed' });
}

/** POST /api/projects/:id/transfer-ownership */
export async function transferOwnership(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const project = requireProject(req);
  const member = requireProjectMember(req);
  const dto = await projectMemberService.transferOwnership(
    project.id,
    { id: member.id, userId: auth.userId, role: member.role },
    req.body.memberId,
  );
  sendSuccess(res, { message: 'Ownership transferred', data: { project: dto } });
}
