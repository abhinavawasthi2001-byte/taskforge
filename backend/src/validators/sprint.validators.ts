import { z } from 'zod';

import { RETROSPECTIVE_ITEM_CATEGORIES, SPRINT_STATUSES } from '@/constants/sprint.constants';

const objectIdSchema = z.string().trim().min(1);

// ── Sprints ──────────────────────────────────────────────────────────────

export const createSprintSchema = z.object({
  boardId: objectIdSchema,
  name: z.string().trim().min(1, 'Sprint name is required').max(100),
  goal: z.string().trim().max(300).optional(),
  description: z.string().trim().max(2000).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  storyPointCapacity: z.coerce.number().min(0).nullable().optional(),
  workingDays: z.coerce.number().int().min(1).max(31).nullable().optional(),
});
export type CreateSprintInput = z.infer<typeof createSprintSchema>;

export const updateSprintSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    goal: z.string().trim().max(300),
    description: z.string().trim().max(2000),
    startDate: z.string().trim().nullable(),
    endDate: z.string().trim().nullable(),
    storyPointCapacity: z.coerce.number().min(0).nullable(),
    workingDays: z.coerce.number().int().min(1).max(31).nullable(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateSprintInput = z.infer<typeof updateSprintSchema>;

export const listSprintsQuerySchema = z.object({
  boardId: objectIdSchema,
  status: z.enum(SPRINT_STATUSES).optional(),
  includeArchived: z.coerce.boolean().optional(),
});
export type ListSprintsQuery = z.infer<typeof listSprintsQuerySchema>;

export const duplicateSprintSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});
export type DuplicateSprintInput = z.infer<typeof duplicateSprintSchema>;

// ── Planning (sprint ↔ backlog issue moves) ───────────────────────────────

export const sprintIssueSchema = z.object({
  issueId: objectIdSchema,
});
export type SprintIssueInput = z.infer<typeof sprintIssueSchema>;

// ── Goals ────────────────────────────────────────────────────────────────

export const createSprintGoalSchema = z.object({
  text: z.string().trim().min(1, 'Goal text is required').max(300),
});
export type CreateSprintGoalInput = z.infer<typeof createSprintGoalSchema>;

export const updateSprintGoalSchema = z
  .object({
    text: z.string().trim().min(1).max(300),
    isCompleted: z.boolean(),
    order: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateSprintGoalInput = z.infer<typeof updateSprintGoalSchema>;

// ── Retrospective ────────────────────────────────────────────────────────

export const updateRetrospectiveSchema = z.object({
  isAnonymous: z.boolean(),
});
export type UpdateRetrospectiveInput = z.infer<typeof updateRetrospectiveSchema>;

export const createRetrospectiveItemSchema = z.object({
  category: z.enum(RETROSPECTIVE_ITEM_CATEGORIES),
  text: z.string().trim().min(1, 'Item text is required').max(1000),
});
export type CreateRetrospectiveItemInput = z.infer<typeof createRetrospectiveItemSchema>;

export const setRetrospectiveItemActionDoneSchema = z.object({
  isActionDone: z.boolean(),
});
export type SetRetrospectiveItemActionDoneInput = z.infer<
  typeof setRetrospectiveItemActionDoneSchema
>;

// ── Standups ─────────────────────────────────────────────────────────────

export const upsertStandupSchema = z.object({
  /** Defaults to today (UTC) when omitted — see `sprint.service.ts#upsertStandup`. */
  date: z.string().trim().optional(),
  yesterday: z.string().trim().max(1000).default(''),
  today: z.string().trim().max(1000).default(''),
  blockers: z.string().trim().max(1000).default(''),
});
export type UpsertStandupInput = z.infer<typeof upsertStandupSchema>;

export const listStandupsQuerySchema = z.object({
  date: z.string().trim().optional(),
});
export type ListStandupsQuery = z.infer<typeof listStandupsQuerySchema>;

// ── Misc ─────────────────────────────────────────────────────────────────

export const activityQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ActivityQuery = z.infer<typeof activityQuerySchema>;
