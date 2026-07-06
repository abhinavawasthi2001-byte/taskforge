import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── Search & Saved Views Validators ──────────────────────────────────────────

export const saveSearchSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  name: z.string().min(1, 'Name is required').max(100),
  queryText: z.string().optional(),
  queryData: z.record(z.string(), z.any()).optional(),
  isPublic: z.boolean().optional(),
  type: z.enum(['issue', 'project', 'global']).optional(),
});

export const updateSavedSearchSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  queryText: z.string().optional(),
  queryData: z.record(z.string(), z.any()).optional(),
  isPublic: z.boolean().optional(),
});

// ── Bookmarks & Pins Validators ──────────────────────────────────────────────

export const favoriteSchema = z.object({
  workspaceId: objectIdSchema,
  targetType: z.enum(['issue', 'project', 'board', 'search']),
  targetId: objectIdSchema,
});

export const pinItemSchema = z.object({
  workspaceId: objectIdSchema,
  targetType: z.enum(['project', 'board', 'search']),
  targetId: objectIdSchema,
});

// ── Bulk Actions Validators ──────────────────────────────────────────────────

export const bulkUpdateSchema = z.object({
  issueIds: z.array(objectIdSchema).min(1, 'At least one issueId is required'),
  action: z.enum(['status', 'assignee', 'priority', 'labels', 'sprint', 'archive', 'delete', 'watch']),
  value: z.any().nullable().optional(),
});

// ── Note Validators ──────────────────────────────────────────────────────────

export const createNoteSchema = z.object({
  workspaceId: objectIdSchema.nullable().optional(),
  title: z.string().min(1, 'Title is required').max(100),
  content: z.string().optional(),
  color: z.string().max(20).optional(),
});

export const updateNoteSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  content: z.string().optional(),
  isPinned: z.boolean().optional(),
  color: z.string().max(20).optional(),
});
