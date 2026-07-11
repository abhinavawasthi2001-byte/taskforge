import { z } from 'zod';

import { RELEASE_STATUSES } from '@/constants/sprint.constants';

const objectIdSchema = z.string().trim().min(1);
/** Mirrors `issue.validators.ts`'s local `richTextDocSchema` — TipTap ProseMirror JSON, loosely shaped since the frontend editor owns the exact node/mark schema. */
const richTextDocSchema = z.object({ type: z.string() }).catchall(z.unknown());

export const createReleaseSchema = z.object({
  projectId: objectIdSchema,
  name: z.string().trim().min(1, 'Release name is required').max(100),
  version: z.string().trim().min(1, 'Version is required').max(50),
  description: z.string().trim().max(2000).optional(),
  targetDate: z.string().trim().optional(),
});
export type CreateReleaseInput = z.infer<typeof createReleaseSchema>;

export const updateReleaseSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    version: z.string().trim().min(1).max(50),
    description: z.string().trim().max(2000),
    targetDate: z.string().trim().nullable(),
    status: z.enum(RELEASE_STATUSES),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'No fields to update' });
export type UpdateReleaseInput = z.infer<typeof updateReleaseSchema>;

export const listReleasesQuerySchema = z.object({
  projectId: objectIdSchema,
  status: z.enum(RELEASE_STATUSES).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});
export type ListReleasesQuery = z.infer<typeof listReleasesQuerySchema>;

/** `content` is TipTap ProseMirror JSON, mirroring `updateIssueSchema`'s `description` field exactly (see issue.validators.ts). */
export const upsertReleaseNoteSchema = z.object({
  content: richTextDocSchema.nullable(),
  contentText: z.string().max(20_000),
  isPublished: z.boolean().optional(),
});
export type UpsertReleaseNoteInput = z.infer<typeof upsertReleaseNoteSchema>;

export const attachReleaseIssueSchema = z.object({
  issueId: objectIdSchema,
});
export type AttachReleaseIssueInput = z.infer<typeof attachReleaseIssueSchema>;
