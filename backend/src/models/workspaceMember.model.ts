import { Schema, model, type Document, type Types } from 'mongoose';

import { MEMBER_STATUSES, type MemberStatus } from '@/constants/workspace.constants';
import { WORKSPACE_ROLES, type WorkspaceRole } from '@/constants/workspaceRoles.constants';

/**
 * One row per (workspace, user) pair. This — not `User.role` — is the
 * source of truth for what a user can do inside a given workspace.
 */
export interface IWorkspaceMember extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  role: WorkspaceRole;
  status: MemberStatus;
  invitedBy: Types.ObjectId | null;
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceMemberSchema = new Schema<IWorkspaceMember>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: WORKSPACE_ROLES, required: true },
    status: { type: String, enum: MEMBER_STATUSES, default: 'active' },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// A user can only have one membership record per workspace.
workspaceMemberSchema.index({ workspaceId: 1, userId: 1 }, { unique: true });

export const WorkspaceMemberModel = model<IWorkspaceMember>(
  'WorkspaceMember',
  workspaceMemberSchema,
);
