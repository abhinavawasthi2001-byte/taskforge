import { z } from 'zod';

import { ISSUE_TYPES } from '@/constants/project.constants';
import { RELATION_TYPES } from '@/models/issueRelation.model';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

export const createIssueSchema = z.object({
  projectId: objectIdSchema,
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title cannot exceed 200 characters'),
  description: z.string().trim().optional(),
  issueType: z.enum(ISSUE_TYPES),
  priorityId: objectIdSchema.optional(),
  statusId: objectIdSchema.optional(),
  assigneeId: objectIdSchema.nullable().optional(),
  sprintId: objectIdSchema.nullable().optional(),
  epicId: objectIdSchema.nullable().optional(),
  parentId: objectIdSchema.nullable().optional(),
  storyPoints: z.number().int().min(0).nullable().optional(),
  originalEstimate: z.number().int().min(0).nullable().optional(), // in minutes
  remainingEstimate: z.number().int().min(0).nullable().optional(), // in minutes
  startDate: z.string().datetime().nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  labels: z.array(objectIdSchema).optional(),
  environment: z.string().trim().max(100).nullable().optional(),
  version: z.string().trim().max(50).nullable().optional(),
  fixVersion: z.string().trim().max(50).nullable().optional(),
  severity: z.enum(['lowest', 'low', 'medium', 'high', 'critical']).nullable().optional(),
  reproducibility: z.enum(['always', 'sometimes', 'rarely', 'never']).nullable().optional(),
  customFields: z.record(z.string(), z.any()).optional(),
});

export const updateIssueSchema = createIssueSchema
  .omit({ projectId: true })
  .partial()
  .extend({
    isArchived: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });

export const listIssuesQuerySchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.optional(),
  assigneeId: z.string().optional(), // Can be ID or "null"
  reporterId: objectIdSchema.optional(),
  epicId: z.string().optional(), // Can be ID or "null"
  parentId: z.string().optional(), // Can be ID or "null"
  sprintId: z.string().optional(), // Can be ID or "null"
  priorityId: objectIdSchema.optional(),
  statusId: objectIdSchema.optional(),
  labelIds: z.string().optional(), // Comma-separated list of Label ObjectIds
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.enum(['created', 'updated', 'priority', 'status', 'due_date', 'story_points']).optional(),
  search: z.string().trim().max(100).optional(),
  filterType: z
    .enum([
      'all',
      'my',
      'assigned_to_me',
      'reported_by_me',
      'open',
      'closed',
      'overdue',
      'completed',
      'blocked',
      'high_priority',
      'recently_updated',
    ])
    .optional(),
  isArchived: z.coerce.boolean().optional(),
});

export const moveIssueSchema = z.object({
  targetProjectId: objectIdSchema,
});

export const mergeIssuesSchema = z.object({
  sourceIssueId: objectIdSchema,
});

export const createCommentSchema = z.object({
  content: z.string().min(1, 'Comment content cannot be empty'),
  parentId: objectIdSchema.nullable().optional(),
});

export const updateCommentSchema = z.object({
  content: z.string().min(1, 'Comment content cannot be empty'),
});

export const createChecklistItemSchema = z.object({
  title: z.string().trim().min(1, 'Checklist title is required').max(200),
  isCompleted: z.boolean().optional(),
  order: z.number().int().optional(),
  parentId: objectIdSchema.nullable().optional(),
});

export const updateChecklistItemSchema = createChecklistItemSchema.partial();

export const logTimeSchema = z.object({
  action: z.enum(['start', 'stop', 'pause', 'log']),
  timeSpentSeconds: z.number().int().positive().optional(),
  description: z.string().trim().max(500).optional(),
  loggedAt: z.string().datetime().optional(),
});

export const createRelationSchema = z.object({
  relatedIssueId: objectIdSchema,
  type: z.enum(RELATION_TYPES),
});
