import type { Request, Response } from 'express';

import { recentItemService } from '@/services/recentItem.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { ListRecentItemsQuery, RecordRecentItemInput } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** POST /api/search/recent-items — a lightweight "I viewed this" beacon; not in the spec's literal endpoint list (which only names "Recent Searches"), added because "Recent Items" is its own explicit spec section and can't exist without something recording a view. */
export async function recordRecentItem(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const input = req.body as RecordRecentItemInput;
  await recentItemService.record(auth.userId, input.workspaceId, input.entityType, input.entityId);
  sendSuccess(res, { statusCode: 201, message: 'Recent item recorded' });
}

/** GET /api/search/recent-items */
export async function listRecentItems(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as ListRecentItemsQuery;
  const items = await recentItemService.listForUser(
    auth.userId,
    query.workspaceId,
    query.limit ?? 20,
    query.entityType,
  );
  sendSuccess(res, { message: 'Recent items fetched', data: { items } });
}
