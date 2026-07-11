import type { Request, Response } from 'express';

import { recentSearchService } from '@/services/recentSearch.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { ListRecentSearchesQuery } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** GET /api/search/recent */
export async function listRecentSearches(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { limit } = req.validatedQuery as ListRecentSearchesQuery;
  const items = await recentSearchService.listForUser(auth.userId, limit ?? 20);
  sendSuccess(res, { message: 'Recent searches fetched', data: { items } });
}

/** DELETE /api/search/recent/:id — not in the spec's literal list; a "Recent Searches" list needs a way to remove one entry. */
export async function deleteRecentSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await recentSearchService.remove(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Recent search removed' });
}

/** DELETE /api/search/recent — clears the whole list. */
export async function clearRecentSearches(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await recentSearchService.clear(auth.userId);
  sendSuccess(res, { message: 'Recent searches cleared' });
}
