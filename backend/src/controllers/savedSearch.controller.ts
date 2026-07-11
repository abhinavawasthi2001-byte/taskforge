import type { Request, Response } from 'express';

import { savedSearchService } from '@/services/savedSearch.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { ExecuteSavedSearchQuery } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** POST /api/search/saved */
export async function createSavedSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { workspaceId } = req.body as { workspaceId: string };
  const savedSearch = await savedSearchService.create(auth.userId, workspaceId, req.body);
  sendSuccess(res, { statusCode: 201, message: 'Saved search created', data: { savedSearch } });
}

/** GET /api/search/saved */
export async function listSavedSearches(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { workspaceId } = req.validatedQuery as { workspaceId: string };
  const data = await savedSearchService.list(workspaceId, auth.userId);
  sendSuccess(res, { message: 'Saved searches fetched', data });
}

/** PATCH /api/search/saved/:id */
export async function updateSavedSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const savedSearch = await savedSearchService.update(req.params.id as string, auth.userId, req.body);
  sendSuccess(res, { message: 'Saved search updated', data: { savedSearch } });
}

/** DELETE /api/search/saved/:id */
export async function deleteSavedSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await savedSearchService.remove(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Saved search deleted' });
}

/** POST /api/search/saved/:id/duplicate — not in the spec's literal endpoint list, added because "Duplicate View" is an explicit feature in the spec's own "Saved Views" section. */
export async function duplicateSavedSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { name } = req.body as { name?: string };
  const savedSearch = await savedSearchService.duplicate(req.params.id as string, auth.userId, name);
  sendSuccess(res, { statusCode: 201, message: 'Saved search duplicated', data: { savedSearch } });
}

/** GET /api/search/saved/:id/execute — "running" a saved view/search; not in the spec's literal endpoint list, but a Saved Search that can't be executed isn't useful. */
export async function executeSavedSearch(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const query = req.validatedQuery as unknown as ExecuteSavedSearchQuery;
  const data = await savedSearchService.execute(req.params.id as string, auth.userId, query.cursor, query.limit);
  sendSuccess(res, { message: 'Saved search executed', data });
}
