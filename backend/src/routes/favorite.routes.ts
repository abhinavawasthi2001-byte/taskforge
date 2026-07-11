import { Router } from 'express';

import * as favoriteController from '@/controllers/favorite.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import { createFavoriteSchema, listFavoritesQuerySchema } from '@/validators/search.validators';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listFavoritesQuerySchema), asyncHandler(favoriteController.listFavorites));
router.post('/', validateBody(createFavoriteSchema), asyncHandler(favoriteController.createFavorite));
router.delete('/:id', asyncHandler(favoriteController.deleteFavorite));

export default router;
