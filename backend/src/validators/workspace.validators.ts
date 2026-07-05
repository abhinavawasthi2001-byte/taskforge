import { z } from 'zod';

import {
  WORKSPACE_INDUSTRIES,
  WORKSPACE_SIZES,
  WORKSPACE_VISIBILITIES,
} from '@/constants/workspace.constants';

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Slug must be at least 3 characters')
  .max(60, 'Slug must be at most 60 characters')
  .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and dashes');

/**
 * Every workspace role EXCEPT 'owner' — ownership is only ever assigned
 * at workspace creation or via the dedicated transfer-ownership flow,
 * never through a generic "set this role" field. Listed explicitly
 * (not derived by filtering `WORKSPACE_ROLES` at runtime) so the literal
 * union type survives for `UpdateMemberInput`/`InviteMembersInput`.
 */
const inviteableRoleSchema = z.enum(
  ['admin', 'project_manager', 'developer', 'reporter', 'guest'],
  {
    message: 'Invalid role',
  },
);

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, 'Workspace name is required').max(100),
  slug: slugSchema.optional(),
  description: z.string().trim().max(500).optional(),
  timezone: z.string().trim().max(64).optional(),
  country: z.string().trim().max(64).optional(),
  industry: z.enum(WORKSPACE_INDUSTRIES).optional(),
  size: z.enum(WORKSPACE_SIZES).optional(),
  website: z.union([z.url('Enter a valid URL'), z.literal('')]).optional(),
  colorTheme: z.string().trim().max(20).optional(),
  visibility: z.enum(WORKSPACE_VISIBILITIES).optional(),
});
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: slugSchema,
    description: z.string().trim().max(500),
    timezone: z.string().trim().max(64),
    country: z.string().trim().max(64),
    industry: z.enum(WORKSPACE_INDUSTRIES),
    size: z.enum(WORKSPACE_SIZES),
    website: z.union([z.url('Enter a valid URL'), z.literal('')]),
    colorTheme: z.string().trim().max(20),
    visibility: z.enum(WORKSPACE_VISIBILITIES),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;

export const listWorkspacesQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  filter: z.enum(['active', 'archived', 'owned', 'joined']).optional(),
  search: z.string().trim().max(100).optional(),
});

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
export type InviteMembersInput = z.infer<typeof inviteMembersSchema>;

export const createInviteLinkSchema = z.object({
  role: inviteableRoleSchema,
});
export type CreateInviteLinkInput = z.infer<typeof createInviteLinkSchema>;

export const listInvitationsQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  status: z.enum(['pending', 'accepted', 'rejected', 'cancelled', 'expired']).optional(),
  search: z.string().trim().max(100).optional(),
});

export const listMembersQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateMemberSchema = z
  .object({
    role: inviteableRoleSchema,
    status: z.enum(['active', 'suspended']),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

export const transferOwnershipSchema = z.object({
  memberId: z.string().min(1, 'memberId is required'),
});
export type TransferOwnershipInput = z.infer<typeof transferOwnershipSchema>;
