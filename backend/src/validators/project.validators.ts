import { z } from 'zod';

import {
  ISSUE_TYPES,
  PROJECT_LIFECYCLE_STATUSES,
  PROJECT_VISIBILITIES,
  STATUS_CATEGORIES,
} from '@/constants/project.constants';

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Slug must be at least 2 characters')
  .max(60, 'Slug must be at most 60 characters')
  .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and dashes');

const keySchema = z
  .string()
  .trim()
  .toUpperCase()
  .min(2, 'Key must be at least 2 characters')
  .max(10, 'Key must be at most 10 characters')
  .regex(
    /^[A-Z][A-Z0-9]*$/,
    'Key must start with a letter and contain only uppercase letters/numbers',
  );

/**
 * Every project role EXCEPT 'owner' — same reasoning as Phase 3's
 * `inviteableRoleSchema`: ownership only ever changes via the dedicated
 * transfer-ownership flow, never a generic "set this role" field.
 */
const assignableProjectRoleSchema = z.enum(['manager', 'developer', 'qa', 'reporter', 'guest'], {
  message: 'Invalid role',
});

export const createProjectSchema = z.object({
  workspaceId: z.string().min(1, 'workspaceId is required'),
  name: z.string().trim().min(1, 'Project name is required').max(100),
  key: keySchema.optional(),
  slug: slugSchema.optional(),
  description: z.string().trim().max(500).optional(),
  visibility: z.enum(PROJECT_VISIBILITIES).optional(),
  colorTheme: z.string().trim().max(20).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  defaultIssueType: z.enum(ISSUE_TYPES).optional(),
  /** Which of the 9 seeded `ProjectTemplate`s to copy labels/statuses/priorities from; omitted or 'blank' seeds only the defaults. */
  templateKey: z.string().trim().optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: slugSchema,
    description: z.string().trim().max(500),
    visibility: z.enum(PROJECT_VISIBILITIES),
    status: z.enum(PROJECT_LIFECYCLE_STATUSES),
    colorTheme: z.string().trim().max(20),
    startDate: z.string().trim(),
    endDate: z.string().trim(),
    defaultAssigneeId: z.string().trim(),
    defaultIssueType: z.enum(ISSUE_TYPES),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const listProjectsQuerySchema = z.object({
  workspaceId: z.string().min(1, 'workspaceId is required'),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  filter: z
    .enum(['all', 'my', 'favorites', 'pinned', 'active', 'planning', 'completed', 'archived'])
    .optional(),
  sort: z.enum(['recent_created', 'recent_updated', 'alphabetical']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const duplicateProjectSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});
export type DuplicateProjectInput = z.infer<typeof duplicateProjectSchema>;

export const listActivityQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

// ── Members ──────────────────────────────────────────────────────────────

export const addProjectMemberSchema = z.object({
  userId: z.string().min(1, 'userId is required'),
  role: assignableProjectRoleSchema,
});
export type AddProjectMemberInput = z.infer<typeof addProjectMemberSchema>;

export const updateProjectMemberSchema = z
  .object({
    role: assignableProjectRoleSchema,
    status: z.enum(['active', 'suspended']),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateProjectMemberInput = z.infer<typeof updateProjectMemberSchema>;

export const transferProjectOwnershipSchema = z.object({
  memberId: z.string().min(1, 'memberId is required'),
});
export type TransferProjectOwnershipInput = z.infer<typeof transferProjectOwnershipSchema>;

export const listProjectMembersQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(100).optional(),
});

// ── Labels ───────────────────────────────────────────────────────────────

export const createProjectLabelSchema = z.object({
  name: z.string().trim().min(1, 'Label name is required').max(50),
  color: z.string().trim().max(20).optional(),
  description: z.string().trim().max(200).optional(),
});
export type CreateProjectLabelInput = z.infer<typeof createProjectLabelSchema>;

export const updateProjectLabelSchema = z
  .object({
    name: z.string().trim().min(1).max(50),
    color: z.string().trim().max(20),
    description: z.string().trim().max(200),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateProjectLabelInput = z.infer<typeof updateProjectLabelSchema>;

// ── Statuses ─────────────────────────────────────────────────────────────

export const createProjectStatusSchema = z.object({
  name: z.string().trim().min(1, 'Status name is required').max(50),
  color: z.string().trim().max(20).optional(),
  category: z.enum(STATUS_CATEGORIES),
  order: z.coerce.number().int().min(0).optional(),
});
export type CreateProjectStatusInput = z.infer<typeof createProjectStatusSchema>;

export const updateProjectStatusSchema = z
  .object({
    name: z.string().trim().min(1).max(50),
    color: z.string().trim().max(20),
    category: z.enum(STATUS_CATEGORIES),
    order: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateProjectStatusInput = z.infer<typeof updateProjectStatusSchema>;

// ── Priorities ───────────────────────────────────────────────────────────

export const createProjectPrioritySchema = z.object({
  name: z.string().trim().min(1, 'Priority name is required').max(50),
  color: z.string().trim().max(20).optional(),
  order: z.coerce.number().int().min(0).optional(),
});
export type CreateProjectPriorityInput = z.infer<typeof createProjectPrioritySchema>;

export const updateProjectPrioritySchema = z
  .object({
    name: z.string().trim().min(1).max(50),
    color: z.string().trim().max(20),
    order: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateProjectPriorityInput = z.infer<typeof updateProjectPrioritySchema>;

// ── Versions (Phase 7) ───────────────────────────────────────────────────
// Structurally identical to Labels/Priorities above — see version.model.ts.

export const createVersionSchema = z.object({
  name: z.string().trim().min(1, 'Version name is required').max(50),
  description: z.string().trim().max(500).optional(),
  releaseDate: z.string().trim().optional(),
});
export type CreateVersionInput = z.infer<typeof createVersionSchema>;

export const updateVersionSchema = z
  .object({
    name: z.string().trim().min(1).max(50),
    description: z.string().trim().max(500),
    releaseId: z.string().trim().min(1).nullable(),
    isReleased: z.boolean(),
    releaseDate: z.string().trim().nullable(),
    order: z.coerce.number().int().min(0),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateVersionInput = z.infer<typeof updateVersionSchema>;
