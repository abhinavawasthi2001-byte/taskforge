import { Schema, model, type Document, type Types } from 'mongoose';

import {
  NOTIFICATION_ENTITY_TYPES,
  NOTIFICATION_TYPES,
  type NotificationEntityType,
  type NotificationType,
} from '@/constants/notification.constants';

/**
 * One row per recipient per event — a comment mentioning three people
 * writes three rows (each user's read/archive/star state is independent,
 * so a shared row with per-user state arrays would grow unboundedly and
 * index terribly).
 *
 * `title`/`body` are rendered display strings frozen AT WRITE TIME (same
 * decision as Phase 5's IssueHistory display values): a notification is a
 * record of what you were told, and must not silently rewrite itself when
 * the issue it points to is later renamed or deleted. The id references
 * exist for deep-linking, not for re-rendering.
 *
 * There is deliberately NO separate Inbox model — the spec's Inbox
 * (Assigned/Mentions/Watching/Unread/Archived/Starred) is a set of VIEWS
 * over this collection (`isStarred` exists to back the Starred tab), the
 * same way Phase 8's "Saved Views" were views over SavedSearch. See
 * docs/phase-9-notifications.md.
 */
export interface INotification extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  actorUserId: Types.ObjectId | null;
  workspaceId: Types.ObjectId | null;
  projectId: Types.ObjectId | null;
  issueId: Types.ObjectId | null;
  entityType: NotificationEntityType | null;
  entityId: Types.ObjectId | null;
  isRead: boolean;
  readAt: Date | null;
  isArchived: boolean;
  archivedAt: Date | null;
  isStarred: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 300 },
    body: { type: String, default: '', trim: true, maxlength: 1000 },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null },
    entityType: { type: String, enum: NOTIFICATION_ENTITY_TYPES, default: null },
    entityId: { type: Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
    isArchived: { type: Boolean, default: false },
    archivedAt: { type: Date, default: null },
    isStarred: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// The feed query in every shape it's asked: plain, unread-only, archived-tab, per-type filter.
notificationSchema.index({ userId: 1, _id: -1 });
notificationSchema.index({ userId: 1, isRead: 1, _id: -1 });
notificationSchema.index({ userId: 1, isArchived: 1, _id: -1 });
notificationSchema.index({ userId: 1, type: 1, _id: -1 });

export const NotificationModel = model<INotification>('Notification', notificationSchema);
