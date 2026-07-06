import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── Sprint Validators ─────────────────────────────────────────────────────────

export const createSprintSchema = z.object({
  projectId: objectIdSchema,
  workspaceId: objectIdSchema,
  name: z.string().min(1, 'Name is required').max(100),
  goal: z.string().max(300).optional(),
  description: z.string().max(500).optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  durationWeeks: z.number().int().min(1).optional(),
  capacityPoints: z.number().int().min(0).optional(),
  workingDaysCount: z.number().int().min(0).optional(),
});

export const updateSprintSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  goal: z.string().max(300).optional(),
  description: z.string().max(500).optional(),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
  durationWeeks: z.number().int().min(1).optional(),
  capacityPoints: z.number().int().min(0).optional(),
  workingDaysCount: z.number().int().min(0).optional(),
  status: z.enum(['planning', 'active', 'completed', 'cancelled']).optional(),
});

export const addIssuesToSprintSchema = z.object({
  issueIds: z.array(objectIdSchema).min(1, 'At least one issue is required'),
});

// ── Release & Version Validators ──────────────────────────────────────────────

export const createVersionSchema = z.object({
  projectId: objectIdSchema,
  name: z.string().min(1, 'Version name (semver) is required').max(30),
  description: z.string().max(500).optional(),
  startDate: z.string().datetime().nullable().optional(),
  releaseDate: z.string().datetime().nullable().optional(),
});

export const createReleaseSchema = z.object({
  projectId: objectIdSchema,
  versionId: objectIdSchema.nullable().optional(),
  name: z.string().min(1, 'Release name is required').max(100),
  description: z.string().max(1000).optional(),
  targetDate: z.string().datetime().nullable().optional(),
});

export const updateReleaseSchema = z.object({
  versionId: objectIdSchema.nullable().optional(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(1000).optional(),
  targetDate: z.string().datetime().nullable().optional(),
  status: z.enum(['upcoming', 'released', 'cancelled']).optional(),
});

export const publishReleaseSchema = z.object({
  notesContent: z.string().optional(),
});

// ── Retro & Standup Validators ────────────────────────────────────────────────

export const createRetroItemSchema = z.object({
  projectId: objectIdSchema,
  category: z.enum(['went_well', 'needs_improvement', 'action_items']),
  content: z.string().min(1, 'Card content is required').max(500),
  isAnonymous: z.boolean().optional(),
});

export const addRetroCommentSchema = z.object({
  content: z.string().min(1, 'Comment text is required').max(300),
});

export const saveStandupSchema = z.object({
  yesterday: z.string().min(1, 'Yesterday tasks summary is required').max(1000),
  today: z.string().min(1, 'Today plan summary is required').max(1000),
  blockers: z.string().max(500).optional(),
  date: z.string().datetime(),
});
