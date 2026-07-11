import { Router } from 'express';

import * as labelController from '@/controllers/projectLabel.controller';
import * as memberController from '@/controllers/projectMember.controller';
import * as priorityController from '@/controllers/projectPriority.controller';
import * as projectController from '@/controllers/project.controller';
import * as statusController from '@/controllers/projectStatus.controller';
import * as versionController from '@/controllers/version.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import {
  requireProjectAccess,
  requireProjectPermission,
  requireProjectRole,
  requireWorkspaceMemberForProjectCreate,
  requireWorkspaceMemberForProjectList,
} from '@/middlewares/projectAccess.middleware';
import { avatarUpload } from '@/middlewares/upload.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  addProjectMemberSchema,
  createProjectLabelSchema,
  createProjectPrioritySchema,
  createProjectSchema,
  createProjectStatusSchema,
  createVersionSchema,
  duplicateProjectSchema,
  listActivityQuerySchema,
  listProjectMembersQuerySchema,
  listProjectsQuerySchema,
  transferProjectOwnershipSchema,
  updateProjectLabelSchema,
  updateProjectMemberSchema,
  updateProjectPrioritySchema,
  updateProjectSchema,
  updateProjectStatusSchema,
  updateVersionSchema,
} from '@/validators/project.validators';

const router = Router();

router.use(authenticate);

// ── Projects ─────────────────────────────────────────────────────────────
// Flat endpoints (not nested under /workspaces/:id), matching the spec's
// literal endpoint list — workspaceId travels in the body (create) or
// query string (list) instead of the URL.
router.post(
  '/',
  requireWorkspaceMemberForProjectCreate,
  validateBody(createProjectSchema),
  asyncHandler(projectController.createProject),
);
router.get(
  '/',
  validateQuery(listProjectsQuerySchema),
  requireWorkspaceMemberForProjectList,
  asyncHandler(projectController.listProjects),
);

router.get('/:id', requireProjectAccess, asyncHandler(projectController.getProject));
router.patch(
  '/:id',
  requireProjectAccess,
  requireProjectPermission('project:edit'),
  validateBody(updateProjectSchema),
  asyncHandler(projectController.updateProject),
);
router.delete(
  '/:id',
  requireProjectAccess,
  requireProjectRole('owner'),
  asyncHandler(projectController.deleteProject),
);

router.post(
  '/:id/archive',
  requireProjectAccess,
  requireProjectPermission('project:edit'),
  asyncHandler(projectController.archiveProject),
);
router.post(
  '/:id/restore',
  requireProjectAccess,
  requireProjectPermission('project:edit'),
  asyncHandler(projectController.restoreProject),
);
// "Duplicate" and "Clone" in the spec's action list are the same operation — one endpoint, see project.service.ts#duplicate.
router.post(
  '/:id/duplicate',
  requireProjectAccess,
  requireProjectPermission('project:edit'),
  validateBody(duplicateProjectSchema),
  asyncHandler(projectController.duplicateProject),
);
router.post('/:id/favorite', requireProjectAccess, asyncHandler(projectController.favoriteProject));
router.post('/:id/pin', requireProjectAccess, asyncHandler(projectController.pinProject));

router.get(
  '/:id/dashboard',
  requireProjectAccess,
  asyncHandler(projectController.getProjectDashboard),
);
router.get(
  '/:id/activity',
  requireProjectAccess,
  validateQuery(listActivityQuerySchema),
  asyncHandler(projectController.getProjectActivity),
);

// Same handlers as GET/PATCH /:id — see project.controller.ts for why this isn't a second implementation.
router.get(
  '/:id/settings',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(projectController.getProjectSettings),
);
router.patch(
  '/:id/settings',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(updateProjectSchema),
  asyncHandler(projectController.updateProjectSettings),
);

router.post(
  '/:id/icon',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  avatarUpload.single('icon'),
  asyncHandler(projectController.uploadProjectIcon),
);
router.delete(
  '/:id/icon',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(projectController.deleteProjectIcon),
);
router.post(
  '/:id/cover',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  avatarUpload.single('cover'),
  asyncHandler(projectController.uploadProjectCover),
);
router.delete(
  '/:id/cover',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(projectController.deleteProjectCover),
);

// ── Members ──────────────────────────────────────────────────────────────
// No invitation flow — `userId` must already be a workspace member; see projectMember.service.ts#add.
router.get(
  '/:id/members',
  requireProjectAccess,
  validateQuery(listProjectMembersQuerySchema),
  asyncHandler(memberController.listMembers),
);
router.post(
  '/:id/members',
  requireProjectAccess,
  requireProjectPermission('member:manage'),
  validateBody(addProjectMemberSchema),
  asyncHandler(memberController.addMember),
);
router.patch(
  '/:id/members/:memberId',
  requireProjectAccess,
  requireProjectPermission('member:manage'),
  validateBody(updateProjectMemberSchema),
  asyncHandler(memberController.updateMember),
);
router.delete(
  '/:id/members/:memberId',
  requireProjectAccess,
  requireProjectPermission('member:manage'),
  asyncHandler(memberController.removeMember),
);
router.post(
  '/:id/transfer-ownership',
  requireProjectAccess,
  requireProjectRole('owner'),
  validateBody(transferProjectOwnershipSchema),
  asyncHandler(memberController.transferOwnership),
);

// ── Labels ───────────────────────────────────────────────────────────────
// GET list endpoints are additions beyond the spec's literal list (which only gave POST/PATCH/DELETE) — a management UI can't work without one.
router.get('/:id/labels', requireProjectAccess, asyncHandler(labelController.listLabels));
router.post(
  '/:id/labels',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(createProjectLabelSchema),
  asyncHandler(labelController.createLabel),
);
router.patch(
  '/:id/labels/:labelId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(updateProjectLabelSchema),
  asyncHandler(labelController.updateLabel),
);
router.delete(
  '/:id/labels/:labelId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(labelController.deleteLabel),
);

// ── Statuses ─────────────────────────────────────────────────────────────
router.get('/:id/statuses', requireProjectAccess, asyncHandler(statusController.listStatuses));
router.post(
  '/:id/statuses',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(createProjectStatusSchema),
  asyncHandler(statusController.createStatus),
);
router.patch(
  '/:id/statuses/:statusId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(updateProjectStatusSchema),
  asyncHandler(statusController.updateStatus),
);
router.delete(
  '/:id/statuses/:statusId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(statusController.deleteStatus),
);

// ── Priorities ───────────────────────────────────────────────────────────
router.get(
  '/:id/priorities',
  requireProjectAccess,
  asyncHandler(priorityController.listPriorities),
);
router.post(
  '/:id/priorities',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(createProjectPrioritySchema),
  asyncHandler(priorityController.createPriority),
);
router.patch(
  '/:id/priorities/:priorityId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(updateProjectPrioritySchema),
  asyncHandler(priorityController.updatePriority),
);
router.delete(
  '/:id/priorities/:priorityId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(priorityController.deletePriority),
);

// ── Versions (Phase 7) ───────────────────────────────────────────────────
// Structurally identical to Labels/Priorities above — a per-project "Fix
// Version"/"Affected Version" taxonomy, gated by the same `settings:manage`
// permission. See version.model.ts for why this is independent from
// Release Management's own `sprint:manage`-gated endpoints.
router.get('/:id/versions', requireProjectAccess, asyncHandler(versionController.listVersions));
router.post(
  '/:id/versions',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(createVersionSchema),
  asyncHandler(versionController.createVersion),
);
router.patch(
  '/:id/versions/:versionId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  validateBody(updateVersionSchema),
  asyncHandler(versionController.updateVersion),
);
router.delete(
  '/:id/versions/:versionId',
  requireProjectAccess,
  requireProjectPermission('settings:manage'),
  asyncHandler(versionController.deleteVersion),
);

export default router;
