import { z } from 'zod';

import {
  ISSUE_REPRODUCIBILITIES,
  ISSUE_RELATION_TYPES,
  ISSUE_SEVERITIES,
} from '@/constants/issue.constants';
import { ISSUE_TYPES } from '@/constants/project.constants';

/** TipTap ProseMirror JSON — validated loosely (must be an object with a `type`); the editor itself is the authority on structural correctness, this just guards against garbage payloads. */
const richTextDocSchema = z.object({ type: z.string() }).catchall(z.unknown());

const objectIdSchema = z.string().trim().min(1);

export const createIssueSchema = z.object({
  projectId: objectIdSchema,
  title: z.string().trim().min(1, 'Title is required').max(300),
  description: richTextDocSchema.optional(),
  descriptionText: z.string().trim().max(20_000).optional(),
  type: z.enum(ISSUE_TYPES).default('task'),
  statusId: objectIdSchema.optional(),
  priorityId: objectIdSchema.optional(),
  assigneeId: objectIdSchema.optional(),
  sprintId: objectIdSchema.optional(),
  epicId: objectIdSchema.optional(),
  parentIssueId: objectIdSchema.optional(),
  labelIds: z.array(objectIdSchema).optional(),
  storyPoints: z.coerce.number().min(0).optional(),
  originalEstimateMinutes: z.coerce.number().min(0).optional(),
  remainingEstimateMinutes: z.coerce.number().min(0).optional(),
  startDate: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  environment: z.string().trim().max(100).optional(),
  version: z.string().trim().max(50).optional(),
  fixVersion: z.string().trim().max(50).optional(),
  severity: z.enum(ISSUE_SEVERITIES).optional(),
  reproducibility: z.enum(ISSUE_REPRODUCIBILITIES).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
});
export type CreateIssueInput = z.infer<typeof createIssueSchema>;

export const updateIssueSchema = z
  .object({
    title: z.string().trim().min(1).max(300),
    description: richTextDocSchema.nullable(),
    descriptionText: z.string().trim().max(20_000),
    statusId: objectIdSchema,
    priorityId: objectIdSchema.nullable(),
    assigneeId: objectIdSchema.nullable(),
    sprintId: objectIdSchema.nullable(),
    epicId: objectIdSchema.nullable(),
    parentIssueId: objectIdSchema.nullable(),
    labelIds: z.array(objectIdSchema),
    storyPoints: z.coerce.number().min(0).nullable(),
    originalEstimateMinutes: z.coerce.number().min(0).nullable(),
    remainingEstimateMinutes: z.coerce.number().min(0).nullable(),
    startDate: z.string().trim().nullable(),
    dueDate: z.string().trim().nullable(),
    environment: z.string().trim().max(100),
    version: z.string().trim().max(50),
    fixVersion: z.string().trim().max(50),
    severity: z.enum(ISSUE_SEVERITIES).nullable(),
    reproducibility: z.enum(ISSUE_REPRODUCIBILITIES).nullable(),
    customFields: z.record(z.string(), z.unknown()),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>;

export const listIssuesQuerySchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  assigneeId: objectIdSchema.optional(),
  reporterId: objectIdSchema.optional(),
  statusId: objectIdSchema.optional(),
  priorityId: objectIdSchema.optional(),
  labelId: objectIdSchema.optional(),
  epicId: objectIdSchema.optional(),
  sprintId: objectIdSchema.optional(),
  parentIssueId: objectIdSchema.optional(),
  type: z.enum(ISSUE_TYPES).optional(),
  /**
   * The spec's canned filter list ("My Issues", "Assigned to Me", ...) —
   * resolved server-side against the caller's identity rather than the
   * frontend computing `assigneeId=<me>` itself, so the same filter
   * works identically from any page.
   */
  filter: z
    .enum([
      'my_issues',
      'assigned_to_me',
      'reported_by_me',
      'open',
      'closed',
      'completed',
      'overdue',
      'blocked',
      'high_priority',
      'recently_updated',
      'all',
    ])
    .optional(),
  sort: z
    .enum(['recent_created', 'recent_updated', 'due_date', 'priority', 'status', 'story_points'])
    .optional(),
  search: z.string().trim().max(200).optional(),
  includeArchived: z.coerce.boolean().optional(),
});
export type ListIssuesQuery = z.infer<typeof listIssuesQuerySchema>;

/** GET /api/issues/stats — an addition (not in the spec's literal endpoint list) powering the project dashboard's issue counters. */
export const issueStatsQuerySchema = z.object({ projectId: objectIdSchema });

export const moveIssueSchema = z.object({ projectId: objectIdSchema });
export type MoveIssueInput = z.infer<typeof moveIssueSchema>;

/** Serves both "Duplicate" and "Clone" from the spec's CRUD list — one endpoint, `cloneToProjectId` optional (see issue.service.ts#duplicate). */
export const duplicateIssueSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  cloneToProjectId: objectIdSchema.optional(),
});
export type DuplicateIssueInput = z.infer<typeof duplicateIssueSchema>;

export const convertIssueTypeSchema = z.object({ type: z.enum(ISSUE_TYPES) });
export type ConvertIssueTypeInput = z.infer<typeof convertIssueTypeSchema>;

export const mergeIssueSchema = z.object({ targetIssueId: objectIdSchema });
export type MergeIssueInput = z.infer<typeof mergeIssueSchema>;

// ── Comments ─────────────────────────────────────────────────────────────

export const createCommentSchema = z.object({
  body: richTextDocSchema,
  bodyText: z.string().trim().max(10_000).optional(),
  parentCommentId: objectIdSchema.optional(),
  mentionedUserIds: z.array(objectIdSchema).optional(),
  attachmentIds: z.array(objectIdSchema).optional(),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const updateCommentSchema = z
  .object({
    body: richTextDocSchema,
    bodyText: z.string().trim().max(10_000),
    isPinned: z.boolean(),
    isResolved: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>;

export const reactToCommentSchema = z.object({ emoji: z.string().trim().min(1).max(8) });
export type ReactToCommentInput = z.infer<typeof reactToCommentSchema>;

export const listCommentsQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

// ── Watchers ─────────────────────────────────────────────────────────────

export const addWatcherSchema = z.object({ userId: objectIdSchema.optional() });
export type AddWatcherInput = z.infer<typeof addWatcherSchema>;

// ── Relations ────────────────────────────────────────────────────────────

export const createRelationSchema = z.object({
  relatedIssueId: objectIdSchema,
  type: z.enum(ISSUE_RELATION_TYPES),
});
export type CreateRelationInput = z.infer<typeof createRelationSchema>;

// ── Checklists ───────────────────────────────────────────────────────────

export const createChecklistSchema = z.object({
  title: z.string().trim().min(1, 'Checklist title is required').max(100),
});
export type CreateChecklistInput = z.infer<typeof createChecklistSchema>;

export const updateChecklistSchema = z
  .object({ title: z.string().trim().min(1).max(100), order: z.coerce.number().int().min(0) })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateChecklistInput = z.infer<typeof updateChecklistSchema>;

export const addChecklistItemSchema = z.object({
  text: z.string().trim().min(1, 'Item text is required').max(300),
  parentItemId: objectIdSchema.optional(),
});
export type AddChecklistItemInput = z.infer<typeof addChecklistItemSchema>;

export const updateChecklistItemSchema = z
  .object({
    text: z.string().trim().min(1).max(300),
    isDone: z.boolean(),
    order: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateChecklistItemInput = z.infer<typeof updateChecklistItemSchema>;

// ── Time tracking ────────────────────────────────────────────────────────

export const createManualTimeLogSchema = z.object({
  minutes: z.coerce.number().positive('Minutes must be greater than 0'),
  description: z.string().trim().max(500).optional(),
  loggedAt: z.string().trim().optional(),
});
export type CreateManualTimeLogInput = z.infer<typeof createManualTimeLogSchema>;

export const listTimeLogsQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

// ── Bulk actions ─────────────────────────────────────────────────────────
// Not in the spec's literal endpoint list — added because the "BULK ACTIONS" feature section can't be implemented without them. See docs/phase-5-issues.md.

const bulkIssueIdsSchema = z
  .array(objectIdSchema)
  .min(1, 'Select at least one issue')
  .max(200, 'Cannot bulk-update more than 200 issues at once');

export const bulkAssignSchema = z.object({
  issueIds: bulkIssueIdsSchema,
  assigneeId: objectIdSchema.nullable(),
});
export const bulkStatusSchema = z.object({
  issueIds: bulkIssueIdsSchema,
  statusId: objectIdSchema,
});
export const bulkPrioritySchema = z.object({
  issueIds: bulkIssueIdsSchema,
  priorityId: objectIdSchema.nullable(),
});
export const bulkLabelsSchema = z.object({
  issueIds: bulkIssueIdsSchema,
  labelIds: z.array(objectIdSchema),
});
export const bulkDeleteSchema = z.object({ issueIds: bulkIssueIdsSchema });
export const bulkArchiveSchema = z.object({ issueIds: bulkIssueIdsSchema });
export const bulkMoveSchema = z.object({ issueIds: bulkIssueIdsSchema, projectId: objectIdSchema });
export const bulkDuplicateSchema = z.object({ issueIds: bulkIssueIdsSchema });

export type BulkAssignInput = z.infer<typeof bulkAssignSchema>;
export type BulkStatusInput = z.infer<typeof bulkStatusSchema>;
export type BulkPriorityInput = z.infer<typeof bulkPrioritySchema>;
export type BulkLabelsInput = z.infer<typeof bulkLabelsSchema>;
export type BulkDeleteInput = z.infer<typeof bulkDeleteSchema>;
export type BulkArchiveInput = z.infer<typeof bulkArchiveSchema>;
export type BulkMoveInput = z.infer<typeof bulkMoveSchema>;
export type BulkDuplicateInput = z.infer<typeof bulkDuplicateSchema>;
