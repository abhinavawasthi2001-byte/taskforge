import { Schema, model, type Document, type Types } from 'mongoose';

import { ACTIVITY_ACTIONS, type ActivityAction } from '@/constants/notification.constants';

/**
 * Phase 9's UNIFIED cross-entity activity feed — the substrate for the
 * Activity Center's workspace/project timelines.
 *
 * This deliberately coexists with (never replaces) the five per-entity
 * logs from Phases 3–7: those are each indexed by their OWN entity id and
 * can't answer "everything that happened in this workspace" without a
 * five-collection $unionWith whose issue-level branch has no
 * workspace-scoped index to run on. Instead, the same Phase 9 hook points
 * that dispatch notifications also append one row here, giving the feed a
 * plain `{workspaceId, _id: -1}` indexed query. Trade-off, documented in
 * docs/phase-9-notifications.md: the unified feed starts at Phase 9
 * deployment (older events live only in the per-entity logs, which remain
 * complete and are still what the per-entity Activity tabs render).
 *
 * `action` is a closed enum (the spec's ACTIVITY TYPES list) and
 * `metadata` carries the display ingredients frozen at write time (issue
 * key, names) — same honest-history reasoning as Notification.
 */
export interface IActivity extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId | null;
  issueId: Types.ObjectId | null;
  actorUserId: Types.ObjectId;
  action: ActivityAction;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', default: null },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', default: null },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ workspaceId: 1, _id: -1 });
activitySchema.index({ projectId: 1, _id: -1 });
activitySchema.index({ workspaceId: 1, action: 1, _id: -1 });

export const ActivityModel = model<IActivity>('Activity', activitySchema);
