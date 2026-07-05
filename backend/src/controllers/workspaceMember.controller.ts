import type { Request, Response } from 'express';

import { workspaceMemberService } from '@/services/workspaceMember.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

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

/** GET /api/workspaces/:id/members */
export async function listMembers(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const query = (req.validatedQuery ?? {}) as { cursor?: string; limit?: number; search?: string };
  const page = await workspaceMemberService.list(member.workspaceId, query);
  sendSuccess(res, { message: 'Members fetched', data: page });
}

/** PATCH /api/workspaces/:id/members/:memberId */
export async function updateMember(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const updated = await workspaceMemberService.update(
    member.workspaceId,
    req.params.memberId as string,
    { id: member.id, userId: auth.userId, role: member.role },
    req.body,
  );
  sendSuccess(res, { message: 'Member updated', data: { member: updated } });
}

/** DELETE /api/workspaces/:id/members/:memberId */
export async function removeMember(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  await workspaceMemberService.remove(member.workspaceId, req.params.memberId as string, {
    id: member.id,
    userId: auth.userId,
    role: member.role,
  });
  sendSuccess(res, { message: 'Member removed' });
}

/** POST /api/workspaces/:id/transfer-ownership */
export async function transferOwnership(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const workspace = await workspaceMemberService.transferOwnership(
    member.workspaceId,
    { id: member.id, userId: auth.userId, role: member.role },
    req.body.memberId,
  );
  sendSuccess(res, { message: 'Ownership transferred', data: { workspace } });
}
