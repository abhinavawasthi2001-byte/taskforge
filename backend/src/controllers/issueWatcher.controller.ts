import type { Request, Response } from 'express';

import { PROJECT_ROLE_PERMISSIONS } from '@/constants/projectRoles.constants';
import { issueWatcherService } from '@/services/issueWatcher.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

function requireIssue(req: Request): NonNullable<Request['issue']> {
  if (!req.issue) {
    throw new ApiError(500, 'Route is missing requireIssueAccess middleware');
  }
  return req.issue;
}

/** Self-follow/unfollow needs no special permission; adding/removing SOMEONE ELSE requires `issue:manage_watchers` — see `issueWatcher.service.ts`'s doc comment. */
function assertCanManageOther(req: Request, targetUserId: string, actorUserId: string): void {
  if (targetUserId === actorUserId) return;
  const granted = req.projectMember ? PROJECT_ROLE_PERMISSIONS[req.projectMember.role] : [];
  if (!granted.includes('issue:manage_watchers')) {
    throw new ApiError(403, 'You do not have permission to manage watchers for other users');
  }
}

/** POST /api/issues/:id/watchers — also backs "Follow Issue" when `userId` is omitted. */
export async function addWatcher(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const targetUserId = (req.body as { userId?: string }).userId ?? auth.userId;
  assertCanManageOther(req, targetUserId, auth.userId);
  const result = await issueWatcherService.add(issue.id, targetUserId);
  sendSuccess(res, { message: 'Watcher added', data: result });
}

/** DELETE /api/issues/:id/watchers/:userId — also backs "Unfollow" when `:userId` is the caller's own id. */
export async function removeWatcher(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  const targetUserId = req.params.userId as string;
  assertCanManageOther(req, targetUserId, auth.userId);
  const result = await issueWatcherService.remove(issue.id, targetUserId);
  sendSuccess(res, { message: 'Watcher removed', data: result });
}

/** GET /api/issues/:id/watchers */
export async function listWatchers(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const watchers = await issueWatcherService.list(issue.id);
  sendSuccess(res, { message: 'Watchers fetched', data: { watchers } });
}
