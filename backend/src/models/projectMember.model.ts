import { Schema, model, type Document, type Types } from 'mongoose';

import { PROJECT_MEMBER_STATUSES, type ProjectMemberStatus } from '@/constants/project.constants';
import { PROJECT_ROLES, type ProjectRole } from '@/constants/projectRoles.constants';

/**
 * One row per (project, user) pair — the source of truth for what a
 * workspace member can do *inside this specific project*. Every
 * `ProjectMember.userId` must already be a member of the project's
 * workspace (enforced in `projectMember.service.ts`, not here); a project
 * has no membership concept independent of its parent workspace.
 */
export interface IProjectMember extends Document<Types.ObjectId> {
  projectId: Types.ObjectId;
  /** Denormalized from Project at creation — lets "all my projects in workspace X" query this collection directly instead of a two-step fetch through Project first. */
  workspaceId: Types.ObjectId;
  userId: Types.ObjectId;
  role: ProjectRole;
  status: ProjectMemberStatus;
  /** Per-user UI state — favoriting/pinning a project is scoped to "your" membership row, not the project itself. */
  isFavorite: boolean;
  isPinned: boolean;
  invitedBy: Types.ObjectId | null;
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const projectMemberSchema = new Schema<IProjectMember>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: PROJECT_ROLES, required: true },
    status: { type: String, enum: PROJECT_MEMBER_STATUSES, default: 'active' },
    isFavorite: { type: Boolean, default: false },
    isPinned: { type: Boolean, default: false },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// A user can only have one membership record per project.
projectMemberSchema.index({ projectId: 1, userId: 1 }, { unique: true });
// Powers "all my project memberships in this workspace" (the Projects List page) directly.
projectMemberSchema.index({ workspaceId: 1, userId: 1 });
// Powers "my favorites"/"my pinned" project lists without scanning every membership row.
projectMemberSchema.index({ userId: 1, isFavorite: 1 });
projectMemberSchema.index({ userId: 1, isPinned: 1 });

export const ProjectMemberModel = model<IProjectMember>('ProjectMember', projectMemberSchema);
