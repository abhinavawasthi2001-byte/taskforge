import { z } from 'zod';

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid ID format');

// ── Preferences Validators ──────────────────────────────────────────────────

const projectPreferenceSchema = z.object({
  projectId: objectIdSchema,
  email: z.boolean(),
  push: z.boolean(),
  inApp: z.boolean(),
  type: z.enum(['all', 'mentions_only', 'assigned_only', 'none']),
});

export const updatePreferencesSchema = z.object({
  workspaceId: objectIdSchema,
  globalEmail: z.boolean().optional(),
  globalPush: z.boolean().optional(),
  globalInApp: z.boolean().optional(),
  projectPreferences: z.array(projectPreferenceSchema).optional(),
  digest: z.enum(['none', 'daily', 'weekly']).optional(),
});

// ── Announcements Validators ────────────────────────────────────────────────

export const createAnnouncementSchema = z.object({
  workspaceId: objectIdSchema,
  projectId: objectIdSchema.nullable().optional(),
  title: z.string().min(1, 'Title is required').max(150),
  content: z.string().min(1, 'Content is required'),
  isPinned: z.boolean().optional(),
  pinnedUntil: z.string().datetime().nullable().optional(),
});

// ── Inbox Validators ────────────────────────────────────────────────────────

export const toggleInboxStarSchema = z.object({
  isStarred: z.boolean(),
});

export const toggleInboxReadSchema = z.object({
  isRead: z.boolean(),
});

export const toggleInboxArchiveSchema = z.object({
  isArchived: z.boolean(),
});
