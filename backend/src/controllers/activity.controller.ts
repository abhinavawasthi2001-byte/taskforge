import type { Request, Response } from 'express';

import { activityFeedService } from '@/services/activityFeed.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { ListActivityQuery } from '@/validators/notification.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** GET /api/activity — the unified feed across every workspace the caller belongs to. */
export async function listMyActivity(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as ListActivityQuery;
  const page = await activityFeedService.feedForUser(auth.userId, query);
  sendSuccess(res, { message: 'Activity fetched', data: page });
}

/** GET /api/activity/workspace/:workspaceId — membership verified by `requireWorkspaceMember`. */
export async function listWorkspaceActivityFeed(req: Request, res: Response): Promise<void> {
  const query = req.validatedQuery as ListActivityQuery;
  if (!req.workspaceMember) throw new ApiError(500, 'Route is missing workspace middleware');
  const page = await activityFeedService.feedForWorkspace(req.workspaceMember.workspaceId, query);
  sendSuccess(res, { message: 'Workspace activity fetched', data: page });
}

/** GET /api/activity/project/:id — visibility-tiered access verified by `requireProjectAccess`. */
export async function listProjectActivityFeed(req: Request, res: Response): Promise<void> {
  const query = req.validatedQuery as ListActivityQuery;
  if (!req.project) throw new ApiError(500, 'Route is missing project access middleware');
  const page = await activityFeedService.feedForProject(req.project.id, query);
  sendSuccess(res, { message: 'Project activity fetched', data: page });
}
