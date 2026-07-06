import { Router } from 'express';
import multer from 'multer';

import * as issueController from '@/controllers/issue.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { requireProjectPermission } from '@/middlewares/projectAccess.middleware';
import {
  requireIssueAccess,
  requireIssuePermission,
  requireProjectAccessForCreate,
  requireWorkspaceMemberForIssueList,
  requireCommentAccess,
  requireAttachmentAccess,
  requireChecklistAccess,
} from '@/middlewares/issueAccess.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createChecklistItemSchema,
  createCommentSchema,
  createIssueSchema,
  createRelationSchema,
  logTimeSchema,
  mergeIssuesSchema,
  moveIssueSchema,
  updateChecklistItemSchema,
  updateCommentSchema,
  updateIssueSchema,
  listIssuesQuerySchema,
} from '@/validators/issue.validators';

const router = Router();

// Multer memory storage configured for generic file uploads (max 50MB)
const attachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
});

// All issue routes require authentication
router.use(authenticate);

// ── Issues ───────────────────────────────────────────────────────────────

router.post(
  '/',
  validateBody(createIssueSchema),
  requireProjectAccessForCreate,
  requireProjectPermission('issue:create'),
  asyncHandler(issueController.createIssue),
);

router.get(
  '/',
  validateQuery(listIssuesQuerySchema),
  requireWorkspaceMemberForIssueList,
  asyncHandler(issueController.listIssues),
);

router.get('/:id', requireIssueAccess, asyncHandler(issueController.getIssue));

router.patch(
  '/:id',
  requireIssueAccess,
  validateBody(updateIssueSchema),
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.updateIssue),
);

router.delete(
  '/:id',
  requireIssueAccess,
  requireIssuePermission('issue:delete'),
  asyncHandler(issueController.deleteIssue),
);

// ── Actions ──────────────────────────────────────────────────────────────

router.post(
  '/:id/archive',
  requireIssueAccess,
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.archiveIssue),
);

router.post(
  '/:id/restore',
  requireIssueAccess,
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.restoreIssue),
);

router.post(
  '/:id/duplicate',
  requireIssueAccess,
  requireIssuePermission('issue:create'),
  asyncHandler(issueController.duplicateIssue),
);

router.post(
  '/:id/clone',
  requireIssueAccess,
  requireIssuePermission('issue:create'),
  asyncHandler(issueController.duplicateIssue), // Maps same as duplicate
);

router.post(
  '/:id/move',
  requireIssueAccess,
  validateBody(moveIssueSchema),
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.moveIssue),
);

router.post(
  '/:id/merge',
  requireIssueAccess,
  validateBody(mergeIssuesSchema),
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.mergeIssues),
);

// ── Comments ─────────────────────────────────────────────────────────────

router.post(
  '/:id/comments',
  requireIssueAccess,
  validateBody(createCommentSchema),
  requireIssuePermission('issue:comment'),
  asyncHandler(issueController.createComment),
);

router.patch(
  '/comments/:id',
  requireCommentAccess,
  validateBody(updateCommentSchema),
  requireIssuePermission('issue:comment'),
  asyncHandler(issueController.updateComment),
);

router.delete(
  '/comments/:id',
  requireCommentAccess,
  asyncHandler(issueController.deleteComment),
);

// ── Watchers ─────────────────────────────────────────────────────────────

router.post(
  '/:id/watchers',
  requireIssueAccess,
  requireIssuePermission('issue:watchers'),
  asyncHandler(issueController.addWatcher),
);

router.delete(
  '/:id/watchers/:userId',
  requireIssueAccess,
  requireIssuePermission('issue:watchers'),
  asyncHandler(issueController.removeWatcher),
);

// ── Attachments ──────────────────────────────────────────────────────────

router.post(
  '/:id/attachments',
  requireIssueAccess,
  attachmentUpload.single('file'),
  requireIssuePermission('issue:upload'),
  asyncHandler(issueController.uploadAttachment),
);

router.delete(
  '/attachments/:id',
  requireAttachmentAccess,
  requireIssuePermission('issue:upload'),
  asyncHandler(issueController.deleteAttachment),
);

// ── Checklists ───────────────────────────────────────────────────────────

router.post(
  '/:id/checklists',
  requireIssueAccess,
  validateBody(createChecklistItemSchema),
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.createChecklistItem),
);

router.patch(
  '/checklists/:id',
  requireChecklistAccess,
  validateBody(updateChecklistItemSchema),
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.updateChecklistItem),
);

router.delete(
  '/checklists/:id',
  requireChecklistAccess,
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.deleteChecklistItem),
);

// ── Time Tracking ────────────────────────────────────────────────────────

router.post(
  '/:id/time-log',
  requireIssueAccess,
  validateBody(logTimeSchema),
  requireIssuePermission('issue:log-time'),
  asyncHandler(issueController.logTime),
);

// ── Relationships ────────────────────────────────────────────────────────

router.post(
  '/:id/relations',
  requireIssueAccess,
  validateBody(createRelationSchema),
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.createRelation),
);

router.delete(
  '/:id/relations/:relatedIssueId/:type',
  requireIssueAccess,
  requireIssuePermission('issue:edit'),
  asyncHandler(issueController.deleteRelation),
);

router.get('/:id/relations', requireIssueAccess, asyncHandler(issueController.listRelations));

// ── Logs, comments lists, and details list queries ──────────────────────

router.get('/:id/activity', requireIssueAccess, asyncHandler(issueController.listActivity));
router.get('/:id/history', requireIssueAccess, asyncHandler(issueController.listHistory));
router.get('/:id/time-log', requireIssueAccess, asyncHandler(issueController.listTimeLogs));
router.get('/:id/comments', requireIssueAccess, asyncHandler(issueController.listComments));
router.get('/:id/attachments', requireIssueAccess, asyncHandler(issueController.listAttachments));
router.get('/:id/checklists', requireIssueAccess, asyncHandler(issueController.listChecklist));
router.get('/:id/watchers', requireIssueAccess, asyncHandler(issueController.listWatchers));

export default router;
