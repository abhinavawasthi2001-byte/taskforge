import type { Request, Response } from 'express';

import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { presenceService } from '@/services/presence.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

/**
 * GET /api/presence?workspaceId= — online/last-seen for every member of a
 * workspace the caller belongs to (membership verified by
 * `requireWorkspaceMemberFromQuery`). Presence is scoped to workspaces the
 * caller shares with each user — never a global "who's online anywhere"
 * view, which would leak cross-tenant activity.
 */
export async function getWorkspacePresence(req: Request, res: Response): Promise<void> {
  if (!req.workspaceMember) throw new ApiError(500, 'Route is missing workspace middleware');

  const members = await workspaceMemberRepository.listAllForWorkspaceWithUsers(
    req.workspaceMember.workspaceId,
  );
  const entries = presenceService.snapshot(members.map((member) => member.user._id.toString()));
  sendSuccess(res, { message: 'Presence fetched', data: { entries } });
}
