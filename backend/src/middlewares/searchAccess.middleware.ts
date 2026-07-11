import type { Request } from 'express';

import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { workspaceRepository } from '@/repositories/workspace.repository';
import { ApiError } from '@/utils/ApiError.util';
import { asyncHandler } from '@/utils/asyncHandler.util';

/**
 * Every Phase 8 route that needs "the caller must belong to workspace X"
 * is flat (`/api/search/...?workspaceId=X`, not nested under
 * `/workspaces/:id/`), so `workspaceAccess.middleware.ts#requireWorkspaceMember`
 * (which only reads `:id`/`:workspaceId` route PARAMS) doesn't apply as-is
 * — same "small, deliberate duplication over a shared helper" convention
 * `boardAccess.middleware.ts`/`sprintAccess.middleware.ts` already
 * established for their own flat routes. Attaches `req.workspaceMember`
 * exactly like the nested-route version does.
 */
async function resolveMembership(req: Request, workspaceId: string | undefined): Promise<void> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  if (!workspaceId) throw new ApiError(422, 'workspaceId is required');

  const workspace = await workspaceRepository.findById(workspaceId);
  if (!workspace) throw new ApiError(404, 'Workspace not found');

  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, req.auth.userId);
  if (!membership) throw new ApiError(404, 'Workspace not found');
  if (membership.status === 'suspended') {
    throw new ApiError(403, 'Your access to this workspace has been suspended');
  }

  req.workspaceMember = {
    id: membership._id.toString(),
    workspaceId: membership.workspaceId.toString(),
    role: membership.role,
  };
}

/** Mount on GET routes carrying `workspaceId` in the (validated) query string. */
export const requireWorkspaceMemberFromQuery = asyncHandler(async (req, _res, next) => {
  await resolveMembership(req, (req.validatedQuery as { workspaceId?: string } | undefined)?.workspaceId);
  next();
});

/** Mount on POST routes carrying `workspaceId` in the body. */
export const requireWorkspaceMemberFromBody = asyncHandler(async (req, _res, next) => {
  await resolveMembership(req, (req.body as { workspaceId?: string } | undefined)?.workspaceId);
  next();
});
