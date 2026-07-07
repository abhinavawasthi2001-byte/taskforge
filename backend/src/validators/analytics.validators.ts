import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── Dashboard Validators ────────────────────────────────────────────────────

const widgetSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  w: z.number().min(1).max(12),
  h: z.number().min(1).max(12),
  x: z.number().min(0),
  y: z.number().min(0),
  filters: z.record(z.string(), z.any()).optional(),
});

export const createDashboardSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  title: z.string().min(1, 'Title is required').max(100),
  visibility: z.enum(['public', 'private', 'workspace']).optional(),
  widgets: z.array(widgetSchema).optional(),
});

export const updateDashboardSchema = z.object({
  title: z.string().max(100).optional(),
  visibility: z.enum(['public', 'private', 'workspace']).optional(),
  isFavorite: z.boolean().optional(),
  widgets: z.array(widgetSchema).optional(),
});

// ── Reports Validators ──────────────────────────────────────────────────────

export const createReportSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  title: z.string().min(1, 'Title is required').max(100),
  type: z.string(),
  filters: z.record(z.string(), z.any()).optional(),
});

export const updateReportSchema = z.object({
  title: z.string().max(100).optional(),
  filters: z.record(z.string(), z.any()).optional(),
});

export const scheduleReportSchema = z.object({
  workspaceId: objectIdSchema,
  reportId: objectIdSchema,
  schedule: z.enum(['daily', 'weekly', 'monthly']),
  recipients: z.array(z.string().email('Invalid email address')).min(1, 'At least one recipient is required'),
});
