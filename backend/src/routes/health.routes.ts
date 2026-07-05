import { Router } from 'express';

import { getHealthStatus } from '@/controllers/health.controller';
import { asyncHandler } from '@/utils/asyncHandler.util';

const router = Router();

router.get('/', asyncHandler(getHealthStatus));

export default router;
