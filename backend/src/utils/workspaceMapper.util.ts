import type { Types } from 'mongoose';

import {
  WORKSPACE_ROLE_PERMISSIONS,
  type WorkspaceRole,
} from '@/constants/workspaceRoles.constants';
import type {
  WorkspaceActivityDto,
  WorkspaceDto,
  WorkspaceInvitationDto,
  WorkspaceMemberDto,
} from '@/interfaces/workspace.interface';
import type { IWorkspace } from '@/models/workspace.model';
import type { IWorkspaceInvitation } from '@/models/workspaceInvitation.model';
import type { WorkspaceActivityWithActor } from '@/repositories/workspaceActivity.repository';
import type { WorkspaceMemberWithUser } from '@/repositories/workspaceMember.repository';

export function toWorkspaceDto(workspace: IWorkspace, myRole: WorkspaceRole): WorkspaceDto {
  return {
    id: workspace._id.toString(),
    name: workspace.name,
    slug: workspace.slug,
    description: workspace.description,
    logoUrl: workspace.logoUrl,
    coverImageUrl: workspace.coverImageUrl,
    timezone: workspace.timezone,
    country: workspace.country,
    industry: workspace.industry,
    size: workspace.size,
    website: workspace.website,
    colorTheme: workspace.colorTheme,
    visibility: workspace.visibility,
    ownerId: workspace.ownerId.toString(),
    isArchived: workspace.isArchived,
    archivedAt: workspace.archivedAt ? workspace.archivedAt.toISOString() : null,
    myRole,
    myPermissions: WORKSPACE_ROLE_PERMISSIONS[myRole],
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

export function toWorkspaceMemberDto(member: WorkspaceMemberWithUser): WorkspaceMemberDto {
  return {
    id: member._id.toString(),
    workspaceId: member.workspaceId.toString(),
    role: member.role,
    status: member.status,
    joinedAt: member.joinedAt.toISOString(),
    user: {
      id: member.user._id.toString(),
      firstName: member.user.firstName,
      lastName: member.user.lastName,
      email: member.user.email,
      username: member.user.username,
      avatarUrl: member.user.avatarUrl,
    },
  };
}

type PopulatedRef<TShape> = Types.ObjectId | (TShape & { _id: Types.ObjectId });

/** An unpopulated ref is a bare ObjectId; a populated one is a plain object carrying the joined fields (e.g. `firstName`). */
function isPopulated<TShape extends object>(
  value: PopulatedRef<TShape>,
): value is TShape & { _id: Types.ObjectId } {
  return typeof value === 'object' && 'firstName' in value;
}

export function toWorkspaceInvitationDto(
  invitation: IWorkspaceInvitation & {
    invitedBy: PopulatedRef<{ firstName: string; lastName: string }>;
  },
): WorkspaceInvitationDto {
  const invitedBy = isPopulated(invitation.invitedBy)
    ? {
        id: invitation.invitedBy._id.toString(),
        firstName: invitation.invitedBy.firstName,
        lastName: invitation.invitedBy.lastName,
      }
    : null;

  return {
    id: invitation._id.toString(),
    workspaceId: invitation.workspaceId.toString(),
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt.toISOString(),
    invitedBy,
    createdAt: invitation.createdAt.toISOString(),
  };
}

export function toWorkspaceActivityDto(activity: WorkspaceActivityWithActor): WorkspaceActivityDto {
  return {
    id: activity._id.toString(),
    action: activity.action,
    metadata: activity.metadata,
    actor: {
      id: activity.actorUserId._id.toString(),
      firstName: activity.actorUserId.firstName,
      lastName: activity.actorUserId.lastName,
      avatarUrl: activity.actorUserId.avatarUrl,
    },
    createdAt: activity.createdAt.toISOString(),
  };
}
