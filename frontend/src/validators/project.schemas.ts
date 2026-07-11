import { z } from 'zod';

import {
  ISSUE_TYPES,
  PROJECT_LIFECYCLE_STATUSES,
  PROJECT_VISIBILITIES,
  STATUS_CATEGORIES,
} from '@/types/project.types';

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

/** Mirrors the backend's `assignableProjectRoleSchema` — 'owner' is never assignable through a generic form. */
const assignableProjectRoleSchema = z.enum(['manager', 'developer', 'qa', 'reporter', 'guest'], {
  message: 'Invalid role',
});

export const createProjectSchema = z.object({
  workspaceId: z.string().min(1),
  name: z.string().trim().min(1, 'Project name is required').max(100),
  key: z.union([keySchema, z.literal('')]).optional(),
  slug: z.union([slugSchema, z.literal('')]).optional(),
  description: z.string().trim().max(500).optional(),
  visibility: z.enum(PROJECT_VISIBILITIES).optional(),
  colorTheme: z.string().trim().max(20).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  defaultIssueType: z.enum(ISSUE_TYPES).optional(),
  templateKey: z.string().trim().optional(),
});
export type CreateProjectFormValues = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(100),
  slug: slugSchema,
  description: z.string().trim().max(500),
  visibility: z.enum(PROJECT_VISIBILITIES),
  status: z.enum(PROJECT_LIFECYCLE_STATUSES),
  colorTheme: z.string().trim().max(20),
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  defaultAssigneeId: z.string().trim(),
  defaultIssueType: z.enum(ISSUE_TYPES),
});
export type UpdateProjectFormValues = z.infer<typeof updateProjectSchema>;

export const duplicateProjectSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});
export type DuplicateProjectFormValues = z.infer<typeof duplicateProjectSchema>;

export const addProjectMemberSchema = z.object({
  userId: z.string().min(1, 'Select a member'),
  role: assignableProjectRoleSchema,
});
export type AddProjectMemberFormValues = z.infer<typeof addProjectMemberSchema>;

export const updateProjectMemberSchema = z.object({
  role: assignableProjectRoleSchema.optional(),
  status: z.enum(['active', 'suspended']).optional(),
});
export type UpdateProjectMemberFormValues = z.infer<typeof updateProjectMemberSchema>;

export const createProjectLabelSchema = z.object({
  name: z.string().trim().min(1, 'Label name is required').max(50),
  color: z.string().trim().max(20).optional(),
  description: z.string().trim().max(200).optional(),
});
export type CreateProjectLabelFormValues = z.infer<typeof createProjectLabelSchema>;

export const updateProjectLabelSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  color: z.string().trim().max(20).optional(),
  description: z.string().trim().max(200).optional(),
});
export type UpdateProjectLabelFormValues = z.infer<typeof updateProjectLabelSchema>;

export const createProjectStatusSchema = z.object({
  name: z.string().trim().min(1, 'Status name is required').max(50),
  color: z.string().trim().max(20).optional(),
  category: z.enum(STATUS_CATEGORIES),
  order: z.coerce.number().int().min(0).optional(),
});
export type CreateProjectStatusFormValues = z.infer<typeof createProjectStatusSchema>;

export const updateProjectStatusSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  color: z.string().trim().max(20).optional(),
  category: z.enum(STATUS_CATEGORIES).optional(),
  order: z.coerce.number().int().min(0).optional(),
});
export type UpdateProjectStatusFormValues = z.infer<typeof updateProjectStatusSchema>;

export const createProjectPrioritySchema = z.object({
  name: z.string().trim().min(1, 'Priority name is required').max(50),
  color: z.string().trim().max(20).optional(),
  order: z.coerce.number().int().min(0).optional(),
});
export type CreateProjectPriorityFormValues = z.infer<typeof createProjectPrioritySchema>;

export const updateProjectPrioritySchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  color: z.string().trim().max(20).optional(),
  order: z.coerce.number().int().min(0).optional(),
});
export type UpdateProjectPriorityFormValues = z.infer<typeof updateProjectPrioritySchema>;

// ── Versions (Phase 7) ───────────────────────────────────────────────────

export const createVersionSchema = z.object({
  name: z.string().trim().min(1, 'Version name is required').max(50),
  description: z.string().trim().max(500).optional(),
  releaseDate: z.string().trim().optional(),
});
export type CreateVersionFormValues = z.infer<typeof createVersionSchema>;

export const updateVersionSchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  description: z.string().trim().max(500).optional(),
  releaseId: z.string().trim().min(1).nullable().optional(),
  isReleased: z.boolean().optional(),
  releaseDate: z.string().trim().nullable().optional(),
  order: z.coerce.number().int().min(0).optional(),
});
export type UpdateVersionFormValues = z.infer<typeof updateVersionSchema>;
