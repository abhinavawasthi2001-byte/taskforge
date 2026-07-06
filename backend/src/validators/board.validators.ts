import { z } from 'zod';

// ── Board Schemas ─────────────────────────────────────────────────────────────

export const createBoardSchema = z.object({
  projectId: z.string().min(1, 'projectId is required'),
  workspaceId: z.string().min(1, 'workspaceId is required'),
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(500).optional(),
  boardType: z.enum(['kanban', 'scrum', 'personal', 'team']).optional(),
  icon: z.string().max(10).nullable().optional(),
  color: z.string().max(20).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});

export const updateBoardSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  icon: z.string().max(10).nullable().optional(),
  color: z.string().max(20).optional(),
  visibility: z.enum(['public', 'private']).optional(),
});

export const duplicateBoardSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
});

export const listBoardsQuerySchema = z.object({
  projectId: z.string().min(1, 'projectId is required'),
  isArchived: z.string().optional(),
  boardType: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.string().optional(),
});

// ── Column Schemas ────────────────────────────────────────────────────────────

export const createColumnSchema = z.object({
  statusId: z.string().min(1, 'statusId is required'),
  name: z.string().min(1, 'Name is required').max(80),
  color: z.string().max(20).optional(),
  icon: z.string().max(10).nullable().optional(),
  wipLimit: z.number().int().min(1).nullable().optional(),
  isDoneColumn: z.boolean().optional(),
});

export const updateColumnSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  color: z.string().max(20).optional(),
  icon: z.string().max(10).nullable().optional(),
  wipLimit: z.number().int().min(1).nullable().optional(),
  isDoneColumn: z.boolean().optional(),
  isCollapsed: z.boolean().optional(),
});

export const reorderColumnsSchema = z.object({
  columns: z
    .array(
      z.object({
        id: z.string().min(1),
        order: z.number(),
      }),
    )
    .min(1),
});

// ── Drag & Drop Schemas ───────────────────────────────────────────────────────

export const moveIssueSchema = z.object({
  issueId: z.string().min(1, 'issueId is required'),
  targetColumnId: z.string().min(1, 'targetColumnId is required'),
  order: z.number(),
});

export const reorderIssuesSchema = z.object({
  columnId: z.string().min(1, 'columnId is required'),
  issueIds: z.array(z.string().min(1)).min(1),
});

// ── Backlog Schemas ───────────────────────────────────────────────────────────

export const backlogMoveSchema = z.object({
  issueId: z.string().min(1, 'issueId is required'),
  targetColumnId: z.string().min(1, 'targetColumnId is required'),
  order: z.number().optional(),
});

// ── Filter Schemas ────────────────────────────────────────────────────────────

export const createBoardFilterSchema = z.object({
  name: z.string().min(1, 'Name is required').max(80),
  filterData: z.record(z.string(), z.unknown()),
});
