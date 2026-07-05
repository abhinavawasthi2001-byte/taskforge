import type { Request, Response } from 'express';

import { userRepository } from '@/repositories/user.repository';
import { workspaceInvitationService } from '@/services/workspaceInvitation.service';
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

async function requireCurrentUser(req: Request) {
  const auth = requireAuth(req);
  const user = await userRepository.findById(auth.userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user;
}

/** POST /api/workspaces/:id/invite */
export async function inviteMembers(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const summary = await workspaceInvitationService.invite(
    member.workspaceId,
    auth.userId,
    req.body,
  );
  sendSuccess(res, { statusCode: 201, message: 'Invitations processed', data: summary });
}

/** GET /api/workspaces/:id/invitations */
export async function listInvitations(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const query = (req.validatedQuery ?? {}) as {
    cursor?: string;
    limit?: number;
    status?: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'expired';
    search?: string;
  };
  const page = await workspaceInvitationService.list(member.workspaceId, query);
  sendSuccess(res, { message: 'Invitations fetched', data: page });
}

/** POST /api/workspaces/invitations/:id/resend */
export async function resendInvitation(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const invitation = await workspaceInvitationService.resend(
    member.workspaceId,
    req.params.id as string,
    auth.userId,
  );
  sendSuccess(res, { message: 'Invitation resent', data: { invitation } });
}

/** DELETE /api/workspaces/invitations/:id */
export async function cancelInvitation(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  await workspaceInvitationService.cancel(member.workspaceId, req.params.id as string);
  sendSuccess(res, { message: 'Invitation cancelled' });
}

/** POST /api/workspaces/invitations/:token/accept */
export async function acceptInvitation(req: Request, res: Response): Promise<void> {
  const user = await requireCurrentUser(req);
  const member = await workspaceInvitationService.accept(req.params.token as string, user);
  sendSuccess(res, { message: 'Invitation accepted', data: { member } });
}

/** POST /api/workspaces/invitations/:token/reject */
export async function rejectInvitation(req: Request, res: Response): Promise<void> {
  const user = await requireCurrentUser(req);
  await workspaceInvitationService.reject(req.params.token as string, user);
  sendSuccess(res, { message: 'Invitation rejected' });
}

/** POST /api/workspaces/:id/invite-link */
export async function createInviteLink(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const link = await workspaceInvitationService.createInviteLink(member.workspaceId, req.body.role);
  sendSuccess(res, { message: 'Invite link created', data: { link } });
}

/** POST /api/workspaces/join/:token */
export async function joinViaLink(req: Request, res: Response): Promise<void> {
  const user = await requireCurrentUser(req);
  const member = await workspaceInvitationService.joinViaLink(req.params.token as string, user);
  sendSuccess(res, { message: 'Joined workspace', data: { member } });
}
