import { Router } from 'express';

import * as activityController from '@/controllers/issueActivity.controller';
import * as attachmentController from '@/controllers/issueAttachment.controller';
import * as bulkController from '@/controllers/issueBulk.controller';
import * as checklistController from '@/controllers/issueChecklist.controller';
import * as commentController from '@/controllers/issueComment.controller';
import * as issueController from '@/controllers/issue.controller';
import * as relationController from '@/controllers/issueRelation.controller';
import * as timeLogController from '@/controllers/issueTimeLog.controller';
import * as watcherController from '@/controllers/issueWatcher.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import {
  requireAttachmentAccess,
  requireChecklistAccess,
  requireCommentAccess,
  requireIssueAccess,
  requireProjectAccessForIssueCreate,
  requireProjectAccessForIssueStats,
  requireWorkspaceAccessForIssueList,
} from '@/middlewares/issueAccess.middleware';
import { requireProjectPermission } from '@/middlewares/projectAccess.middleware';
import { issueAttachmentUpload } from '@/middlewares/upload.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  addChecklistItemSchema,
  addWatcherSchema,
  bulkArchiveSchema,
  bulkAssignSchema,
  bulkDeleteSchema,
  bulkDuplicateSchema,
  bulkLabelsSchema,
  bulkMoveSchema,
  bulkPrioritySchema,
  bulkStatusSchema,
  convertIssueTypeSchema,
  createChecklistSchema,
  createCommentSchema,
  createIssueSchema,
  createManualTimeLogSchema,
  createRelationSchema,
  duplicateIssueSchema,
  issueStatsQuerySchema,
  listCommentsQuerySchema,
  listIssuesQuerySchema,
  listTimeLogsQuerySchema,
  mergeIssueSchema,
  moveIssueSchema,
  reactToCommentSchema,
  updateChecklistItemSchema,
  updateChecklistSchema,
  updateCommentSchema,
  updateIssueSchema,
} from '@/validators/issue.validators';

const router = Router();

router.use(authenticate);

// ── Issues ───────────────────────────────────────────────────────────────
// Flat endpoints (not nested under /projects/:id), matching the spec's literal endpoint list.
router.post(
  '/',
  requireProjectAccessForIssueCreate,
  requireProjectPermission('issue:create'),
  validateBody(createIssueSchema),
  asyncHandler(issueController.createIssue),
);
router.get(
  '/',
  validateQuery(listIssuesQuerySchema),
  requireWorkspaceAccessForIssueList,
  asyncHandler(issueController.listIssues),
);
// Addition — powers the project dashboard's issue counters (mounted before `/:id` so "stats" is never swallowed as an id).
router.get(
  '/stats',
  validateQuery(issueStatsQuerySchema),
  requireProjectAccessForIssueStats,
  asyncHandler(issueController.getIssueStats),
);

router.get('/:id', requireIssueAccess, asyncHandler(issueController.getIssue));
router.patch(
  '/:id',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  validateBody(updateIssueSchema),
  asyncHandler(issueController.updateIssue),
);
router.delete(
  '/:id',
  requireIssueAccess,
  requireProjectPermission('issue:delete'),
  asyncHandler(issueController.deleteIssue),
);

router.post(
  '/:id/archive',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  asyncHandler(issueController.archiveIssue),
);
router.post(
  '/:id/restore',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  asyncHandler(issueController.restoreIssue),
);
// "Duplicate" and "Clone" both appear in the spec's endpoint list — same implementation, see issue.service.ts#duplicate.
router.post(
  '/:id/duplicate',
  requireIssueAccess,
  requireProjectPermission('issue:create'),
  validateBody(duplicateIssueSchema),
  asyncHandler(issueController.duplicateIssue),
);
router.post(
  '/:id/clone',
  requireIssueAccess,
  requireProjectPermission('issue:create'),
  validateBody(duplicateIssueSchema),
  asyncHandler(issueController.duplicateIssue),
);
router.post(
  '/:id/move',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  validateBody(moveIssueSchema),
  asyncHandler(issueController.moveIssue),
);
// Addition — "Convert Issue Type" is in the spec's CRUD list but has no listed endpoint.
router.post(
  '/:id/convert',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  validateBody(convertIssueTypeSchema),
  asyncHandler(issueController.convertIssueType),
);
router.post(
  '/:id/merge',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  validateBody(mergeIssueSchema),
  asyncHandler(issueController.mergeIssue),
);

// Additions — power the Subtasks/Epics feature sections.
router.get('/:id/subtasks', requireIssueAccess, asyncHandler(issueController.listSubtasks));
router.get(
  '/:id/epic-children',
  requireIssueAccess,
  asyncHandler(issueController.listEpicChildren),
);

// ── Comments ─────────────────────────────────────────────────────────────
router.post(
  '/:id/comments',
  requireIssueAccess,
  requireProjectPermission('issue:comment'),
  validateBody(createCommentSchema),
  asyncHandler(commentController.createComment),
);
// Addition — a comment thread can't render without a list endpoint.
router.get(
  '/:id/comments',
  requireIssueAccess,
  validateQuery(listCommentsQuerySchema),
  asyncHandler(commentController.listComments),
);
// Flat, per the spec's literal list (not nested under /:id).
router.patch(
  '/comments/:id',
  requireCommentAccess,
  validateBody(updateCommentSchema),
  asyncHandler(commentController.updateComment),
);
router.delete('/comments/:id', requireCommentAccess, asyncHandler(commentController.deleteComment));
// Addition — backs the spec's Emoji reactions.
router.post(
  '/comments/:id/react',
  requireCommentAccess,
  validateBody(reactToCommentSchema),
  asyncHandler(commentController.reactToComment),
);

// ── Watchers / Followers ─────────────────────────────────────────────────
// Also backs "Follow"/"Unfollow" — see issueWatcher.service.ts's doc comment.
router.post(
  '/:id/watchers',
  requireIssueAccess,
  validateBody(addWatcherSchema),
  asyncHandler(watcherController.addWatcher),
);
router.delete(
  '/:id/watchers/:userId',
  requireIssueAccess,
  asyncHandler(watcherController.removeWatcher),
);
router.get('/:id/watchers', requireIssueAccess, asyncHandler(watcherController.listWatchers));

// ── Attachments ──────────────────────────────────────────────────────────
router.post(
  '/:id/attachments',
  requireIssueAccess,
  requireProjectPermission('issue:upload'),
  issueAttachmentUpload.single('file'),
  asyncHandler(attachmentController.uploadAttachment),
);
// Addition — an attachment gallery can't render without a list endpoint.
router.get(
  '/:id/attachments',
  requireIssueAccess,
  asyncHandler(attachmentController.listAttachments),
);
// Flat, per the spec's literal list.
router.delete(
  '/attachments/:id',
  requireAttachmentAccess,
  requireProjectPermission('issue:upload'),
  asyncHandler(attachmentController.deleteAttachment),
);
// Addition — powers the spec's "Version History" attachment feature.
router.get(
  '/attachments/:id/versions',
  requireAttachmentAccess,
  asyncHandler(attachmentController.listAttachmentVersions),
);

// ── Checklists ───────────────────────────────────────────────────────────
router.get('/:id/checklists', requireIssueAccess, asyncHandler(checklistController.listChecklists));
router.post(
  '/:id/checklists',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  validateBody(createChecklistSchema),
  asyncHandler(checklistController.createChecklist),
);
// Flat, per the spec's literal list.
router.patch(
  '/checklists/:id',
  requireChecklistAccess,
  requireProjectPermission('issue:edit'),
  validateBody(updateChecklistSchema),
  asyncHandler(checklistController.updateChecklist),
);
router.delete(
  '/checklists/:id',
  requireChecklistAccess,
  requireProjectPermission('issue:edit'),
  asyncHandler(checklistController.deleteChecklist),
);
// Additions — "Todo Items" can't be managed with only checklist-level CRUD.
router.post(
  '/checklists/:id/items',
  requireChecklistAccess,
  requireProjectPermission('issue:edit'),
  validateBody(addChecklistItemSchema),
  asyncHandler(checklistController.addChecklistItem),
);
router.patch(
  '/checklists/:id/items/:itemId',
  requireChecklistAccess,
  requireProjectPermission('issue:edit'),
  validateBody(updateChecklistItemSchema),
  asyncHandler(checklistController.updateChecklistItem),
);
router.delete(
  '/checklists/:id/items/:itemId',
  requireChecklistAccess,
  requireProjectPermission('issue:edit'),
  asyncHandler(checklistController.deleteChecklistItem),
);

// ── Time tracking ────────────────────────────────────────────────────────
// The spec's one literal endpoint — manual entry.
router.post(
  '/:id/time-log',
  requireIssueAccess,
  requireProjectPermission('issue:log_time'),
  validateBody(createManualTimeLogSchema),
  asyncHandler(timeLogController.logManualTime),
);
// Additions — Start/Pause/Stop Timer and Time History are explicit spec features with no listed endpoints.
router.get(
  '/:id/time-log',
  requireIssueAccess,
  validateQuery(listTimeLogsQuerySchema),
  asyncHandler(timeLogController.listTimeLogs),
);
router.post(
  '/:id/time-log/start',
  requireIssueAccess,
  requireProjectPermission('issue:log_time'),
  asyncHandler(timeLogController.startTimer),
);
router.post(
  '/:id/time-log/pause',
  requireIssueAccess,
  requireProjectPermission('issue:log_time'),
  asyncHandler(timeLogController.pauseTimer),
);
router.post(
  '/:id/time-log/stop',
  requireIssueAccess,
  requireProjectPermission('issue:log_time'),
  asyncHandler(timeLogController.stopTimer),
);
router.get(
  '/:id/time-log/running',
  requireIssueAccess,
  asyncHandler(timeLogController.getRunningTimer),
);

// ── Relations ────────────────────────────────────────────────────────────
// Addition — Issue Relationships is an explicit spec feature with no listed endpoints.
router.get('/:id/relations', requireIssueAccess, asyncHandler(relationController.listRelations));
router.post(
  '/:id/relations',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  validateBody(createRelationSchema),
  asyncHandler(relationController.createRelation),
);
router.delete(
  '/:id/relations/:relationId',
  requireIssueAccess,
  requireProjectPermission('issue:edit'),
  asyncHandler(relationController.deleteRelation),
);

// ── Activity / History ───────────────────────────────────────────────────
router.get('/:id/activity', requireIssueAccess, asyncHandler(activityController.getIssueActivity));
router.get('/:id/history', requireIssueAccess, asyncHandler(activityController.getIssueHistory));

// ── Bulk actions ─────────────────────────────────────────────────────────
// Flat and NOT in the spec's literal endpoint list — permission is re-checked per issue inside issueBulk.service.ts since one call can span several projects.
router.post(
  '/bulk/assign',
  validateBody(bulkAssignSchema),
  asyncHandler(bulkController.bulkAssign),
);
router.post(
  '/bulk/status',
  validateBody(bulkStatusSchema),
  asyncHandler(bulkController.bulkStatus),
);
router.post(
  '/bulk/priority',
  validateBody(bulkPrioritySchema),
  asyncHandler(bulkController.bulkPriority),
);
router.post(
  '/bulk/labels',
  validateBody(bulkLabelsSchema),
  asyncHandler(bulkController.bulkLabels),
);
router.post(
  '/bulk/archive',
  validateBody(bulkArchiveSchema),
  asyncHandler(bulkController.bulkArchive),
);
router.post(
  '/bulk/delete',
  validateBody(bulkDeleteSchema),
  asyncHandler(bulkController.bulkDelete),
);
router.post('/bulk/move', validateBody(bulkMoveSchema), asyncHandler(bulkController.bulkMove));
router.post(
  '/bulk/duplicate',
  validateBody(bulkDuplicateSchema),
  asyncHandler(bulkController.bulkDuplicate),
);

export default router;
