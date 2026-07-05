import { Schema, model, type Document, type Types } from 'mongoose';

import { INVITATION_STATUSES, type InvitationStatus } from '@/constants/workspace.constants';
import { WORKSPACE_ROLES, type WorkspaceRole } from '@/constants/workspaceRoles.constants';

/**
 * Single-use, email-targeted invitation. Distinct from the workspace's
 * reusable invite-link token (stored on `Workspace` itself) — an email
 * invitation is consumed by exactly one accept/reject/cancel and always
 * targets a known address.
 */
export interface IWorkspaceInvitation extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  email: string;
  role: WorkspaceRole;
  invitedBy: Types.ObjectId;
  tokenHash: string;
  status: InvitationStatus;
  expiresAt: Date;
  acceptedAt: Date | null;
  rejectedAt: Date | null;
  acceptedByUserId: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceInvitationSchema = new Schema<IWorkspaceInvitation>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    role: { type: String, enum: WORKSPACE_ROLES, required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: INVITATION_STATUSES, default: 'pending', index: true },
    expiresAt: { type: Date, required: true },
    acceptedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    acceptedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export const WorkspaceInvitationModel = model<IWorkspaceInvitation>(
  'WorkspaceInvitation',
  workspaceInvitationSchema,
);
