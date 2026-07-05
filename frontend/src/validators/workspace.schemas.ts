import { z } from 'zod';

import {
  WORKSPACE_INDUSTRIES,
  WORKSPACE_SIZES,
  WORKSPACE_VISIBILITIES,
} from '@/types/workspace.types';

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Slug must be at least 3 characters')
  .max(60, 'Slug must be at most 60 characters')
  .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and dashes');

/** Mirrors the backend's `inviteableRoleSchema` — 'owner' is never assignable through a generic form. */
const inviteableRoleSchema = z.enum(
  ['admin', 'project_manager', 'developer', 'reporter', 'guest'],
  {
    message: 'Invalid role',
  },
);

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, 'Workspace name is required').max(100),
  slug: z.union([slugSchema, z.literal('')]).optional(),
  description: z.string().trim().max(500).optional(),
  timezone: z.string().trim().max(64).optional(),
  country: z.string().trim().max(64).optional(),
  industry: z.enum(WORKSPACE_INDUSTRIES).optional(),
  size: z.enum(WORKSPACE_SIZES).optional(),
  website: z.union([z.url('Enter a valid URL'), z.literal('')]).optional(),
  colorTheme: z.string().trim().max(20).optional(),
  visibility: z.enum(WORKSPACE_VISIBILITIES).optional(),
});

export type CreateWorkspaceFormValues = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(1, 'Workspace name is required').max(100),
  slug: slugSchema,
  description: z.string().trim().max(500),
  timezone: z.string().trim().max(64),
  country: z.string().trim().max(64),
  industry: z.enum(WORKSPACE_INDUSTRIES),
  size: z.enum(WORKSPACE_SIZES),
  website: z.union([z.url('Enter a valid URL'), z.literal('')]),
  colorTheme: z.string().trim().max(20),
  visibility: z.enum(WORKSPACE_VISIBILITIES),
});

export type UpdateWorkspaceFormValues = z.infer<typeof updateWorkspaceSchema>;

export const inviteMembersSchema = z.object({
  invites: z
    .array(
      z.object({
        email: z.email('Enter a valid email address'),
        role: inviteableRoleSchema,
      }),
    )
    .min(1, 'Add at least one invite')
    .max(50, 'You can invite at most 50 people at once'),
});

export type InviteMembersFormValues = z.infer<typeof inviteMembersSchema>;

export const createInviteLinkSchema = z.object({
  role: inviteableRoleSchema,
});

export type CreateInviteLinkFormValues = z.infer<typeof createInviteLinkSchema>;

export const updateMemberSchema = z.object({
  role: inviteableRoleSchema.optional(),
  status: z.enum(['active', 'suspended']).optional(),
});

export type UpdateMemberFormValues = z.infer<typeof updateMemberSchema>;
