import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Append-only audit trail for the workspace's "Recent Activity" feed and
 * (later) Audit Logs. `action` is a dot-namespaced string
 * (`workspace.created`, `member.invited`, `member.role_changed`, ...)
 * rather than an enum, so new activity types in future phases don't
 * require a schema migration.
 */
export interface IWorkspaceActivity extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const workspaceActivitySchema = new Schema<IWorkspaceActivity>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const WorkspaceActivityModel = model<IWorkspaceActivity>(
  'WorkspaceActivity',
  workspaceActivitySchema,
);
