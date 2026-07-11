import type { Request, Response } from 'express';

import { favoriteService } from '@/services/favorite.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import type { CreateFavoriteInput, ListFavoritesQuery } from '@/validators/search.validators';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) throw new ApiError(401, 'Authentication required');
  return req.auth;
}

/** POST /api/favorites */
export async function createFavorite(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const input = req.body as CreateFavoriteInput;
  const favorite = await favoriteService.add(auth.userId, input.entityType, input.entityId);
  sendSuccess(res, { statusCode: 201, message: 'Added to favorites', data: { favorite } });
}

/** DELETE /api/favorites/:id */
export async function deleteFavorite(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await favoriteService.remove(req.params.id as string, auth.userId);
  sendSuccess(res, { message: 'Removed from favorites' });
}

/** GET /api/favorites — not in the spec's literal endpoint list (which only gave POST/DELETE), added because a Favorites page can't work without listing them. */
export async function listFavorites(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const { entityType } = req.validatedQuery as ListFavoritesQuery;
  const items = await favoriteService.listForUser(auth.userId, entityType);
  sendSuccess(res, { message: 'Favorites fetched', data: { items } });
}
