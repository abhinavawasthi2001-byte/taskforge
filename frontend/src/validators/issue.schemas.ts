import { z } from 'zod';

import { ISSUE_REPRODUCIBILITIES, ISSUE_SEVERITIES, type RichTextDoc } from '@/types/issue.types';
import { ISSUE_TYPES } from '@/types/project.types';

/** A plain `z.record` (not `.object({type}).catchall()`) — the intersection type `catchall` produces confuses react-hook-form's `FieldValues` inference when nested inside a larger schema. The backend is the authoritative validator for the doc's actual shape. */
const richTextDocSchema = z.record(z.string(), z.unknown()) as z.ZodType<RichTextDoc>;

/**
 * `description`/`descriptionText` are deliberately NOT part of this
 * schema even though the backend accepts them on the same endpoint —
 * the rich-text doc lives in a `useState` next to the form (see
 * `issues/new/page.tsx`), not as a react-hook-form `Controller` field,
 * so folding it into this schema's inferred type is what was producing
 * a `zodResolver`/`FieldValues` generic mismatch (a plain `Record<string,
 * unknown>` field confuses RHF's exact-keys inference when nested this
 * deep). `issueApi.create`'s parameter type adds them back on top of
 * `CreateIssueFormValues`.
 */
export const createIssueSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(1, 'Title is required').max(300),
  type: z.enum(ISSUE_TYPES),
  statusId: z.string().trim().optional(),
  priorityId: z.string().trim().optional(),
  assigneeId: z.string().trim().optional(),
  epicId: z.string().trim().optional(),
  parentIssueId: z.string().trim().optional(),
  labelIds: z.array(z.string()).optional(),
  storyPoints: z.number().min(0).optional(),
  originalEstimateMinutes: z.number().min(0).optional(),
  startDate: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
  environment: z.string().trim().max(100).optional(),
  version: z.string().trim().max(50).optional(),
  fixVersion: z.string().trim().max(50).optional(),
  severity: z.enum(ISSUE_SEVERITIES).optional(),
  reproducibility: z.enum(ISSUE_REPRODUCIBILITIES).optional(),
});
export type CreateIssueFormValues = z.infer<typeof createIssueSchema>;

export const updateIssueSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  description: richTextDocSchema.nullable().optional(),
  descriptionText: z.string().trim().max(20_000).optional(),
  statusId: z.string().trim().optional(),
  priorityId: z.string().trim().nullable().optional(),
  assigneeId: z.string().trim().nullable().optional(),
  epicId: z.string().trim().nullable().optional(),
  parentIssueId: z.string().trim().nullable().optional(),
  sprintId: z.string().trim().nullable().optional(),
  labelIds: z.array(z.string()).optional(),
  storyPoints: z.number().min(0).nullable().optional(),
  originalEstimateMinutes: z.number().min(0).nullable().optional(),
  remainingEstimateMinutes: z.number().min(0).nullable().optional(),
  startDate: z.string().trim().nullable().optional(),
  dueDate: z.string().trim().nullable().optional(),
  environment: z.string().trim().max(100).optional(),
  version: z.string().trim().max(50).optional(),
  fixVersion: z.string().trim().max(50).optional(),
  severity: z.enum(ISSUE_SEVERITIES).nullable().optional(),
  reproducibility: z.enum(ISSUE_REPRODUCIBILITIES).nullable().optional(),
});
export type UpdateIssueFormValues = z.infer<typeof updateIssueSchema>;

export const createCommentSchema = z.object({
  body: richTextDocSchema,
  bodyText: z.string().trim().max(10_000).optional(),
  parentCommentId: z.string().trim().optional(),
  mentionedUserIds: z.array(z.string()).optional(),
});
export type CreateCommentFormValues = z.infer<typeof createCommentSchema>;

export const createManualTimeLogSchema = z.object({
  minutes: z.number().positive('Minutes must be greater than 0'),
  description: z.string().trim().max(500).optional(),
  loggedAt: z.string().trim().optional(),
});
export type CreateManualTimeLogFormValues = z.infer<typeof createManualTimeLogSchema>;

export const createChecklistSchema = z.object({
  title: z.string().trim().min(1, 'Checklist title is required').max(100),
});
export type CreateChecklistFormValues = z.infer<typeof createChecklistSchema>;
