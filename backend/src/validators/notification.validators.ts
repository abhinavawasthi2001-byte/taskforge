import { z } from 'zod';

import {
  ACTIVITY_ACTIONS,
  DIGEST_FREQUENCIES,
  NOTIFICATION_MODES,
  NOTIFICATION_TYPES,
} from '@/constants/notification.constants';

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'Must be a valid id');

const cursorSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid cursor').optional();
const limitSchema = z.coerce.number().int().min(1).max(100).optional();

export const listNotificationsQuerySchema = z.object({
  cursor: cursorSchema,
  limit: limitSchema,
  view: z.enum(['all', 'unread', 'read', 'archived', 'starred']).optional(),
  type: z.enum(NOTIFICATION_TYPES).optional(),
  search: z.string().trim().max(200).optional(),
});
export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;

export const updateNotificationPreferenceSchema = z.object({
  workspaceId: objectIdSchema.nullable().optional(),
  projectId: objectIdSchema.nullable().optional(),
  mode: z.enum(NOTIFICATION_MODES).optional(),
  channels: z
    .object({
      inApp: z.boolean().optional(),
      email: z.boolean().optional(),
      push: z.boolean().optional(),
    })
    .optional(),
  digest: z.enum(DIGEST_FREQUENCIES).optional(),
});
export type UpdateNotificationPreferenceInput = z.infer<typeof updateNotificationPreferenceSchema>;

export const listActivityQuerySchema = z.object({
  cursor: cursorSchema,
  limit: limitSchema,
  action: z.enum(ACTIVITY_ACTIONS).optional(),
  actorUserId: objectIdSchema.optional(),
});
export type ListActivityQuery = z.infer<typeof listActivityQuerySchema>;

export const createAnnouncementSchema = z.object({
  workspaceId: objectIdSchema,
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().max(5000).optional(),
  isPinned: z.boolean().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;

export const updateAnnouncementSchema = z.object({
  workspaceId: objectIdSchema,
  title: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().max(5000).optional(),
  isPinned: z.boolean().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;

export const listAnnouncementsQuerySchema = z.object({
  workspaceId: objectIdSchema,
  cursor: cursorSchema,
  limit: limitSchema,
  activeOnly: z.coerce.boolean().optional(),
});
export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;

export const presenceQuerySchema = z.object({
  workspaceId: objectIdSchema,
});
export type PresenceQuery = z.infer<typeof presenceQuerySchema>;

export const inboxListQuerySchema = z.object({
  cursor: cursorSchema,
  limit: limitSchema,
});
export type InboxListQuery = z.infer<typeof inboxListQuerySchema>;
