import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Append-only audit trail for a project's "Recent Activity" widget and
 * Audit Logs tab — same shape and reasoning as `WorkspaceActivity`
 * (Phase 3): `action` is a dot-namespaced string rather than an enum so
 * new activity types in later phases (issue.created, sprint.started, ...)
 * don't require a schema migration.
 */
export interface IProjectActivity extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const projectActivitySchema = new Schema<IProjectActivity>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const ProjectActivityModel = model<IProjectActivity>(
  'ProjectActivity',
  projectActivitySchema,
);
