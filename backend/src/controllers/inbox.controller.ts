import type { Request, Response } from 'express';

import { issueRepository } from '@/repositories/issue.repository';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { mentionRepository } from '@/repositories/mention.repository';
import { notificationService } from '@/services/notification.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toMentionDto } from '@/utils/notificationMapper.util';
import type { InboxListQuery } from '@/validators/notification.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/**
 * GET /api/inbox — the Inbox page's tab badges. The tab LISTS come from
 * the sources they're views over: Assigned/Unread/Archived/Starred from
 * `GET /api/notifications?view=...`, Mentions from `/api/inbox/mentions`,
 * Watching from `/api/inbox/watching`. No Inbox model exists — see
 * docs/phase-9-notifications.md.
 */
export async function getInboxSummary(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const summary = await notificationService.inboxSummary(auth.userId);
  sendSuccess(res, { message: 'Inbox summary fetched', data: { summary } });
}

/** GET /api/inbox/mentions — the caller's mention history, newest first. */
export async function listInboxMentions(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as InboxListQuery;
  const page = await mentionRepository.listForUser(auth.userId, {
    cursor: query.cursor,
    limit: resolveLimit(query.limit),
  });
  sendSuccess(res, {
    message: 'Mentions fetched',
    data: { items: page.items.map(toMentionDto), nextCursor: page.nextCursor },
  });
}

/** GET /api/inbox/watching — the issues the caller watches, as light rows (id/key/title + routing ids). */
export async function listInboxWatching(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as InboxListQuery;
  const limit = resolveLimit(query.limit);

  const watchRows = await issueWatcherRepository.listForUser(auth.userId, limit);
  const issues = await issueRepository.findManyByIds(watchRows.map((row) => row.issueId));
  const items = issues.map((issue) => ({
    id: issue._id.toString(),
    key: issue.key,
    title: issue.title,
    workspaceId: issue.workspaceId.toString(),
    projectId: issue.projectId.toString(),
    isArchived: issue.isArchived,
  }));

  sendSuccess(res, { message: 'Watched issues fetched', data: { items, nextCursor: null } });
}
