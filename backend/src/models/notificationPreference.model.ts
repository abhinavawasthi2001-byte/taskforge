import { Schema, model, type Document, type Types } from 'mongoose';

import {
  DIGEST_FREQUENCIES,
  NOTIFICATION_MODES,
  type DigestFrequency,
  type NotificationMode,
} from '@/constants/notification.constants';

/**
 * One document per (user, scope), where scope is global
 * (workspaceId+projectId both null), per-workspace (projectId null), or
 * per-project. Resolution at dispatch time is most-specific-wins:
 * project pref → workspace pref → global pref → built-in default
 * (everything on, mode 'all', no digest). A user with zero rows has
 * simply never customized anything — the default applies without a
 * seeded document per user (no backfill migration needed).
 *
 * `lastDigestSentAt` lives here rather than on User because a digest is a
 * property of the preference that requested it — deleting the preference
 * (reverting to default, digest 'none') correctly forgets the send state.
 */
export interface INotificationPreference extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId | null;
  projectId: Types.ObjectId | null;
  mode: NotificationMode;
  channels: {
    inApp: boolean;
    email: boolean;
    push: boolean;
  };
  digest: DigestFrequency;
  lastDigestSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationPreferenceSchema = new Schema<INotificationPreference>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', default: null },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    mode: { type: String, enum: NOTIFICATION_MODES, default: 'all' },
    channels: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    digest: { type: String, enum: DIGEST_FREQUENCIES, default: 'none' },
    lastDigestSentAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationPreferenceSchema.index({ userId: 1, workspaceId: 1, projectId: 1 }, { unique: true });
// The digest scheduler's scan: "who has a daily/weekly digest due?"
notificationPreferenceSchema.index({ digest: 1, lastDigestSentAt: 1 });

export const NotificationPreferenceModel = model<INotificationPreference>(
  'NotificationPreference',
  notificationPreferenceSchema,
);
