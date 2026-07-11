import { Router } from 'express';

import * as pinnedItemController from '@/controllers/pinnedItem.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import { createPinnedItemSchema, listPinnedItemsQuerySchema } from '@/validators/search.validators';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listPinnedItemsQuerySchema), asyncHandler(pinnedItemController.listPinnedItems));
router.post('/', validateBody(createPinnedItemSchema), asyncHandler(pinnedItemController.createPinnedItem));
router.delete('/:id', asyncHandler(pinnedItemController.deletePinnedItem));

export default router;
