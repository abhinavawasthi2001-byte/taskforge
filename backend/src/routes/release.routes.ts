import { Router } from 'express';

import * as releaseController from '@/controllers/release.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { requireProjectPermission } from '@/middlewares/projectAccess.middleware';
import {
  requireProjectAccessForReleaseCreate,
  requireProjectAccessForReleaseList,
  requireReleaseAccess,
} from '@/middlewares/releaseAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  attachReleaseIssueSchema,
  createReleaseSchema,
  listReleasesQuerySchema,
  updateReleaseSchema,
  upsertReleaseNoteSchema,
} from '@/validators/release.validators';

const router = Router();

router.use(authenticate);

// Release CRUD reuses `sprint:manage` — the same permission gates the full
// sprint lifecycle AND release/version management, per projectRoles.constants.ts's
// Phase 7 doc comment (Release Management doesn't get its own role system).
router.post(
  '/',
  requireProjectAccessForReleaseCreate,
  requireProjectPermission('sprint:manage'),
  validateBody(createReleaseSchema),
  asyncHandler(releaseController.createRelease),
);
router.get(
  '/',
  validateQuery(listReleasesQuerySchema),
  requireProjectAccessForReleaseList,
  asyncHandler(releaseController.listReleases),
);

router.get('/:id', requireReleaseAccess, asyncHandler(releaseController.getRelease));
router.patch(
  '/:id',
  requireReleaseAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(updateReleaseSchema),
  asyncHandler(releaseController.updateRelease),
);
router.delete(
  '/:id',
  requireReleaseAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(releaseController.deleteRelease),
);

// ── Release notes ────────────────────────────────────────────────────────
router.get('/:id/note', requireReleaseAccess, asyncHandler(releaseController.getReleaseNote));
router.put(
  '/:id/note',
  requireReleaseAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(upsertReleaseNoteSchema),
  asyncHandler(releaseController.upsertReleaseNote),
);

// ── Attached issues ───────────────────────────────────────────────────────
router.post(
  '/:id/issues',
  requireReleaseAccess,
  requireProjectPermission('sprint:manage'),
  validateBody(attachReleaseIssueSchema),
  asyncHandler(releaseController.attachReleaseIssue),
);
router.delete(
  '/:id/issues/:issueId',
  requireReleaseAccess,
  requireProjectPermission('sprint:manage'),
  asyncHandler(releaseController.detachReleaseIssue),
);

export default router;
