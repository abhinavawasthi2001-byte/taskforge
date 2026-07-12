import { INVITATION_TTL_DAYS, INVITE_LINK_TTL_DAYS } from '@/constants/workspace.constants';
import type { WorkspaceRole } from '@/constants/workspaceRoles.constants';
import { env } from '@/config/env.config';
import type {
  CursorPageDto,
  WorkspaceInvitationDto,
  WorkspaceInviteLinkDto,
  WorkspaceMemberDto,
} from '@/interfaces/workspace.interface';
import type { IUser } from '@/models/user.model';
import { userRepository } from '@/repositories/user.repository';
import { workspaceActivityRepository } from '@/repositories/workspaceActivity.repository';
import { workspaceInvitationRepository } from '@/repositories/workspaceInvitation.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { workspaceRepository } from '@/repositories/workspace.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { emailService } from '@/services/email.service';
import { ApiError } from '@/utils/ApiError.util';
import { generateOpaqueToken, hashToken } from '@/utils/cryptoToken.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toWorkspaceMemberDto } from '@/utils/workspaceMapper.util';
import type { IWorkspaceInvitation } from '@/models/workspaceInvitation.model';
import type { InviteMembersInput } from '@/validators/workspace.validators';

interface InviteSummary {
  sent: WorkspaceInvitationDto[];
  skipped: Array<{ email: string; reason: string }>;
}

function toInvitationDtoLoose(
  invitation: IWorkspaceInvitation,
  inviter: Pick<IUser, '_id' | 'firstName' | 'lastName'>,
): WorkspaceInvitationDto {
  return {
    id: invitation._id.toString(),
    workspaceId: invitation.workspaceId.toString(),
    email: invitation.email,
    role: invitation.role,
    status: invitation.status,
    expiresAt: invitation.expiresAt.toISOString(),
    invitedBy: {
      id: inviter._id.toString(),
      firstName: inviter.firstName,
      lastName: inviter.lastName,
    },
    createdAt: invitation.createdAt.toISOString(),
  };
}

export const workspaceInvitationService = {
  async invite(
    workspaceId: string,
    actorUserId: string,
    input: InviteMembersInput,
  ): Promise<InviteSummary> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    const inviter = await userRepository.findById(actorUserId);
    if (!inviter) {
      throw new ApiError(404, 'User not found');
    }

    const summary: InviteSummary = { sent: [], skipped: [] };

    for (const invite of input.invites) {
      const email = invite.email.toLowerCase();

      const existingUser = await userRepository.findByEmail(email);
      if (existingUser) {
        const existingMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
          workspaceId,
          existingUser._id,
        );
        if (existingMembership) {
          summary.skipped.push({ email, reason: 'Already a member of this workspace' });
          continue;
        }
      }

      const pending = await workspaceInvitationRepository.findPendingByWorkspaceAndEmail(
        workspaceId,
        email,
      );
      if (pending) {
        summary.skipped.push({ email, reason: 'An invitation is already pending for this email' });
        continue;
      }

      const token = generateOpaqueToken();
      const invitation = await workspaceInvitationRepository.create({
        workspaceId: workspace._id,
        email,
        role: invite.role as WorkspaceRole,
        invitedBy: inviter._id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + INVITATION_TTL_DAYS * 86_400_000),
      });

      await emailService.sendWorkspaceInvitationEmail(
        email,
        `${inviter.firstName} ${inviter.lastName}`,
        workspace.name,
        token,
      );
      await workspaceActivityRepository.log({
        workspaceId: workspace._id,
        actorUserId: inviter._id,
        action: 'member.invited',
        metadata: { email, role: invite.role },
      });
      // Phase 9: in-app companion to the invitation email, when the invited
      // address already belongs to an account.
      await collabNotificationsService.onWorkspaceInvitationCreated(
        email,
        workspace._id.toString(),
        workspace.name,
        inviter._id.toString(),
      );

      summary.sent.push(toInvitationDtoLoose(invitation, inviter));
    }

    return summary;
  },

  async list(
    workspaceId: string,
    options: {
      cursor?: string;
      limit?: number;
      status?: IWorkspaceInvitation['status'];
      search?: string;
    },
  ): Promise<CursorPageDto<WorkspaceInvitationDto>> {
    const limit = resolveLimit(options.limit);
    const { items, nextCursor } = await workspaceInvitationRepository.listForWorkspace(
      workspaceId,
      {
        cursor: options.cursor,
        limit,
        status: options.status,
        search: options.search,
      },
    );

    const inviterIds = [...new Set(items.map((i) => i.invitedBy.toString()))];
    const inviters = await Promise.all(inviterIds.map((id) => userRepository.findById(id)));
    const inviterById = new Map(inviters.filter(Boolean).map((u) => [u!._id.toString(), u!]));

    return {
      items: items.map((invitation) => {
        const inviter = inviterById.get(invitation.invitedBy.toString());
        return {
          id: invitation._id.toString(),
          workspaceId: invitation.workspaceId.toString(),
          email: invitation.email,
          role: invitation.role,
          status: invitation.status,
          expiresAt: invitation.expiresAt.toISOString(),
          invitedBy: inviter
            ? {
                id: inviter._id.toString(),
                firstName: inviter.firstName,
                lastName: inviter.lastName,
              }
            : null,
          createdAt: invitation.createdAt.toISOString(),
        };
      }),
      nextCursor,
    };
  },

  async resend(
    workspaceId: string,
    invitationId: string,
    actorUserId: string,
  ): Promise<WorkspaceInvitationDto> {
    const invitation = await workspaceInvitationRepository.findById(invitationId);
    if (!invitation || invitation.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Invitation not found');
    }
    if (invitation.status !== 'pending') {
      throw new ApiError(400, `This invitation is ${invitation.status} and can't be resent`);
    }

    const workspace = await workspaceRepository.findById(workspaceId);
    const inviter = await userRepository.findById(actorUserId);
    if (!workspace || !inviter) {
      throw new ApiError(404, 'Workspace or inviter not found');
    }

    const token = generateOpaqueToken();
    const updated = await workspaceInvitationRepository.updateById(invitationId, {
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + INVITATION_TTL_DAYS * 86_400_000),
    });
    if (!updated) {
      throw new ApiError(404, 'Invitation not found');
    }

    await emailService.sendWorkspaceInvitationEmail(
      invitation.email,
      `${inviter.firstName} ${inviter.lastName}`,
      workspace.name,
      token,
    );
    await workspaceActivityRepository.log({
      workspaceId: workspace._id,
      actorUserId: inviter._id,
      action: 'member.invitation_resent',
      metadata: { email: invitation.email },
    });

    return toInvitationDtoLoose(updated, inviter);
  },

  async cancel(workspaceId: string, invitationId: string): Promise<void> {
    const invitation = await workspaceInvitationRepository.findById(invitationId);
    if (!invitation || invitation.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Invitation not found');
    }
    if (invitation.status !== 'pending') {
      throw new ApiError(400, `This invitation is ${invitation.status} and can't be cancelled`);
    }

    await workspaceInvitationRepository.updateById(invitationId, { status: 'cancelled' });
  },

  /**
   * `token` — the opaque value from the emailed link, NOT the
   * invitation's database id. Mirrors Phase 2's verify-email/reset-
   * password pattern: a guessable resource id would let someone probe
   * invitation existence/status; the token can't be.
   */
  async accept(token: string, currentUser: IUser): Promise<WorkspaceMemberDto> {
    const invitation = await workspaceInvitationRepository.findByTokenHash(hashToken(token));
    if (!invitation) {
      throw new ApiError(404, 'Invitation not found');
    }
    if (invitation.expiresAt < new Date() && invitation.status === 'pending') {
      await workspaceInvitationRepository.updateById(invitation._id, { status: 'expired' });
      throw new ApiError(400, 'This invitation has expired');
    }
    if (invitation.status !== 'pending') {
      throw new ApiError(400, `This invitation is ${invitation.status}`);
    }
    if (invitation.email !== currentUser.email.toLowerCase()) {
      throw new ApiError(403, 'This invitation was sent to a different email address');
    }

    const existingMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
      invitation.workspaceId,
      currentUser._id,
    );
    if (existingMembership) {
      await workspaceInvitationRepository.updateById(invitation._id, {
        status: 'accepted',
        acceptedAt: new Date(),
        acceptedByUserId: currentUser._id,
      });
      const withUser = await workspaceMemberRepository.findByIdWithUser(existingMembership._id);
      return toWorkspaceMemberDto(withUser!);
    }

    const member = await workspaceMemberRepository.create({
      workspaceId: invitation.workspaceId,
      userId: currentUser._id,
      role: invitation.role,
      invitedBy: invitation.invitedBy,
    });

    await workspaceInvitationRepository.updateById(invitation._id, {
      status: 'accepted',
      acceptedAt: new Date(),
      acceptedByUserId: currentUser._id,
    });

    await workspaceActivityRepository.log({
      workspaceId: invitation.workspaceId,
      actorUserId: currentUser._id,
      action: 'member.joined',
      metadata: { via: 'invitation' },
    });
    // Phase 9: workspace owner/admins learn a member arrived + unified feed row.
    await collabNotificationsService.onWorkspaceMemberJoined(
      invitation.workspaceId.toString(),
      currentUser._id.toString(),
    );

    const withUser = await workspaceMemberRepository.findByIdWithUser(member._id);
    return toWorkspaceMemberDto(withUser!);
  },

  async reject(token: string, currentUser: IUser): Promise<void> {
    const invitation = await workspaceInvitationRepository.findByTokenHash(hashToken(token));
    if (!invitation) {
      throw new ApiError(404, 'Invitation not found');
    }
    if (invitation.status !== 'pending') {
      throw new ApiError(400, `This invitation is ${invitation.status}`);
    }
    if (invitation.email !== currentUser.email.toLowerCase()) {
      throw new ApiError(403, 'This invitation was sent to a different email address');
    }

    await workspaceInvitationRepository.updateById(invitation._id, {
      status: 'rejected',
      rejectedAt: new Date(),
    });
  },

  async createInviteLink(
    workspaceId: string,
    role: WorkspaceRole,
  ): Promise<WorkspaceInviteLinkDto> {
    const token = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + INVITE_LINK_TTL_DAYS * 86_400_000);

    const workspace = await workspaceRepository.updateById(workspaceId, {
      inviteLinkTokenHash: hashToken(token),
      inviteLinkRole: role,
      inviteLinkExpiresAt: expiresAt,
    });
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    return { url: `${env.clientOrigin}/join/${token}`, role, expiresAt: expiresAt.toISOString() };
  },

  async joinViaLink(token: string, currentUser: IUser): Promise<WorkspaceMemberDto> {
    const workspace = await workspaceRepository.findByInviteLinkTokenHash(hashToken(token));
    if (
      !workspace ||
      !workspace.inviteLinkExpiresAt ||
      workspace.inviteLinkExpiresAt < new Date()
    ) {
      throw new ApiError(404, 'This invite link is invalid or has expired');
    }

    const existing = await workspaceMemberRepository.findByWorkspaceAndUser(
      workspace._id,
      currentUser._id,
    );
    if (existing) {
      const withUser = await workspaceMemberRepository.findByIdWithUser(existing._id);
      return toWorkspaceMemberDto(withUser!);
    }

    const member = await workspaceMemberRepository.create({
      workspaceId: workspace._id,
      userId: currentUser._id,
      role: (workspace.inviteLinkRole as WorkspaceRole) ?? 'guest',
    });

    await workspaceActivityRepository.log({
      workspaceId: workspace._id,
      actorUserId: currentUser._id,
      action: 'member.joined',
      metadata: { via: 'invite_link' },
    });
    // Phase 9: workspace owner/admins learn a member arrived + unified feed row.
    await collabNotificationsService.onWorkspaceMemberJoined(
      workspace._id.toString(),
      currentUser._id.toString(),
    );

    const withUser = await workspaceMemberRepository.findByIdWithUser(member._id);
    return toWorkspaceMemberDto(withUser!);
  },
};
