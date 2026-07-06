import { Router } from 'express';

import * as releaseController from '@/controllers/release.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createVersionSchema,
  createReleaseSchema,
  updateReleaseSchema,
  publishReleaseSchema,
} from '@/validators/sprint.validators';

const router = Router();

router.use(authenticate);

// ── Versions ─────────────────────────────────────────────────────────────────
router.post(
  '/versions',
  validateBody(createVersionSchema),
  asyncHandler(releaseController.createVersion),
);

router.get(
  '/versions',
  asyncHandler(releaseController.listVersions),
);

// ── Releases ─────────────────────────────────────────────────────────────────
router.post(
  '/',
  validateBody(createReleaseSchema),
  asyncHandler(releaseController.createRelease),
);

router.get(
  '/',
  asyncHandler(releaseController.listReleases),
);

router.patch(
  '/:id',
  validateBody(updateReleaseSchema),
  asyncHandler(releaseController.updateRelease),
);

router.delete(
  '/:id',
  asyncHandler(releaseController.deleteRelease),
);

router.get(
  '/:id/notes',
  asyncHandler(releaseController.getReleaseNotes),
);

router.post(
  '/:id/publish',
  validateBody(publishReleaseSchema),
  asyncHandler(releaseController.publishRelease),
);

export default router;
