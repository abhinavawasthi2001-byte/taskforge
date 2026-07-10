import { z } from 'zod';

import { BOARD_TYPES, BOARD_VISIBILITIES } from '@/constants/board.constants';
import { ISSUE_TYPES } from '@/constants/project.constants';

const objectIdSchema = z.string().trim().min(1);

// ── Boards ───────────────────────────────────────────────────────────────

export const createBoardSchema = z.object({
  projectId: objectIdSchema,
  name: z.string().trim().min(1, 'Board name is required').max(100),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(20).optional(),
  color: z.string().trim().max(20).optional(),
  type: z.enum(BOARD_TYPES).default('kanban'),
  visibility: z.enum(BOARD_VISIBILITIES).optional(),
});
export type CreateBoardInput = z.infer<typeof createBoardSchema>;

export const updateBoardSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500),
    icon: z.string().trim().max(20),
    color: z.string().trim().max(20),
    type: z.enum(BOARD_TYPES),
    visibility: z.enum(BOARD_VISIBILITIES),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;

export const listBoardsQuerySchema = z.object({
  projectId: objectIdSchema,
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  /** Named distinctly from Issues' `includeArchived` (which is additive — both sets) — this is an exclusive toggle for the Boards List page's Active/Archived tabs. */
  archivedOnly: z.coerce.boolean().optional(),
});
export type ListBoardsQuery = z.infer<typeof listBoardsQuerySchema>;

/** Serves both "Duplicate" and "Clone" from the spec's CRUD list — one endpoint, matching Phase 5's `issue.duplicate` precedent. Copies columns/config only, never card placements — see docs/phase-6-boards.md. */
export const duplicateBoardSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});
export type DuplicateBoardInput = z.infer<typeof duplicateBoardSchema>;

// ── Columns ──────────────────────────────────────────────────────────────

export const createColumnSchema = z.object({
  name: z.string().trim().min(1, 'Column name is required').max(50),
  color: z.string().trim().max(20).optional(),
  icon: z.string().trim().max(20).optional(),
  wipLimit: z.coerce.number().int().positive().nullable().optional(),
  statusIds: z.array(objectIdSchema).min(1, 'At least one status must be mapped'),
  isDoneColumn: z.boolean().optional(),
});
export type CreateColumnInput = z.infer<typeof createColumnSchema>;

export const updateColumnSchema = z
  .object({
    name: z.string().trim().min(1).max(50),
    color: z.string().trim().max(20),
    icon: z.string().trim().max(20),
    wipLimit: z.coerce.number().int().positive().nullable(),
    statusIds: z.array(objectIdSchema).min(1),
    isDoneColumn: z.boolean(),
    isArchived: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateColumnInput = z.infer<typeof updateColumnSchema>;

export const reorderColumnsSchema = z.object({
  columnIds: z.array(objectIdSchema).min(1),
});
export type ReorderColumnsInput = z.infer<typeof reorderColumnsSchema>;

// ── Drag & drop ──────────────────────────────────────────────────────────

/**
 * One shape handles single-card AND multi-select drags alike (`issueIds`
 * is always an array, even for one card) — see docs/phase-6-boards.md's
 * "Drag & Drop" section. `toColumnId: null` moves into the Backlog.
 * `beforeIssueId` anchors the drop position; omitted/`null` appends to
 * the end of the target bucket.
 */
export const moveIssuesSchema = z.object({
  issueIds: z.array(objectIdSchema).min(1).max(200),
  toColumnId: objectIdSchema.nullable(),
  beforeIssueId: objectIdSchema.nullable().optional(),
});
export type MoveIssuesInput = z.infer<typeof moveIssuesSchema>;

// ── Backlog ──────────────────────────────────────────────────────────────

export const backlogQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(200).optional(),
});
export type BacklogQuery = z.infer<typeof backlogQuerySchema>;

/** Reuses `moveIssuesSchema`'s shape — moving INTO the backlog is just `toColumnId: null`; moving OUT is a normal column id. */
export const backlogMoveSchema = moveIssuesSchema;

// ── Saved filters ────────────────────────────────────────────────────────

const boardFilterCriteriaSchema = z.object({
  assigneeIds: z.array(objectIdSchema).optional(),
  priorityIds: z.array(objectIdSchema).optional(),
  statusIds: z.array(objectIdSchema).optional(),
  reporterIds: z.array(objectIdSchema).optional(),
  labelIds: z.array(objectIdSchema).optional(),
  types: z.array(z.enum(ISSUE_TYPES)).optional(),
  epicIds: z.array(objectIdSchema).optional(),
  sprintIds: z.array(objectIdSchema).optional(),
  dueBefore: z.string().trim().optional(),
  overdue: z.boolean().optional(),
});

export const createBoardFilterSchema = z.object({
  name: z.string().trim().min(1, 'Filter name is required').max(80),
  criteria: boardFilterCriteriaSchema,
  isShared: z.boolean().optional(),
});
export type CreateBoardFilterInput = z.infer<typeof createBoardFilterSchema>;

export const updateBoardFilterSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    criteria: boardFilterCriteriaSchema,
    isShared: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateBoardFilterInput = z.infer<typeof updateBoardFilterSchema>;

export const activityQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ActivityQuery = z.infer<typeof activityQuerySchema>;
