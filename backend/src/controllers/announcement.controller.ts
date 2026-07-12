import type { Request, Response } from 'express';

import { announcementService } from '@/services/announcement.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
  UpdateAnnouncementInput,
} from '@/validators/notification.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

function requireWorkspaceMember(req: Request): NonNullable<Request['workspaceMember']> {
  if (!req.workspaceMember) throw new ApiError(500, 'Route is missing workspace middleware');
  return req.workspaceMember;
}

/** POST /api/announcements — `workspace:manage` enforced at the route. */
export async function createAnnouncement(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const member = requireWorkspaceMember(req);
  const input = req.body as CreateAnnouncementInput;
  const announcement = await announcementService.create(member.workspaceId, auth.userId, input);
  sendSuccess(res, { statusCode: 201, message: 'Announcement published', data: { announcement } });
}

/** GET /api/announcements?workspaceId= */
export async function listAnnouncements(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const query = req.validatedQuery as ListAnnouncementsQuery;
  const page = await announcementService.list(member.workspaceId, {
    cursor: query.cursor,
    limit: query.limit,
    activeOnly: query.activeOnly,
  });
  sendSuccess(res, { message: 'Announcements fetched', data: page });
}

/** PATCH /api/announcements/:id — body carries workspaceId; `workspace:manage` enforced at the route. */
export async function updateAnnouncement(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  const input = req.body as UpdateAnnouncementInput;
  const announcement = await announcementService.update(
    req.params.id as string,
    member.workspaceId,
    input,
  );
  sendSuccess(res, { message: 'Announcement updated', data: { announcement } });
}

/** DELETE /api/announcements/:id?workspaceId= — `workspace:manage` enforced at the route. */
export async function deleteAnnouncement(req: Request, res: Response): Promise<void> {
  const member = requireWorkspaceMember(req);
  await announcementService.remove(req.params.id as string, member.workspaceId);
  sendSuccess(res, { message: 'Announcement deleted' });
}
