import { Router } from 'express';

import * as templateController from '@/controllers/projectTemplate.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';

/** Read-only — see seeds/projectTemplate.seed.ts. Added beyond the spec's literal endpoint list so the template-selection UI has something to fetch instead of hardcoding template metadata in the frontend bundle. */
const router = Router();

router.use(authenticate);
router.get('/', asyncHandler(templateController.listProjectTemplates));

export default router;
