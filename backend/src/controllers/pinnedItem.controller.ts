import type { Request, Response } from 'express';

import { pinnedItemService } from '@/services/pinnedItem.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { CreatePinnedItemInput, ListPinnedItemsQuery } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** POST /api/pinned */
export async function createPinnedItem(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const input = req.body as CreatePinnedItemInput;
  const pinnedItem = await pinnedItemService.add(auth.userId, input.entityType, input.entityId);
  sendSuccess(res, { statusCode: 201, message: 'Pinned', data: { pinnedItem } });
}

/** DELETE /api/pinned/:id */
export async function deletePinnedItem(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await pinnedItemService.remove(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Unpinned' });
}

/** GET /api/pinned — not in the spec's literal endpoint list, added for the same reason `GET /api/favorites` was. */
export async function listPinnedItems(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { entityType } = req.validatedQuery as ListPinnedItemsQuery;
  const items = await pinnedItemService.listForUser(auth.userId, entityType);
  sendSuccess(res, { message: 'Pinned items fetched', data: { items } });
}
