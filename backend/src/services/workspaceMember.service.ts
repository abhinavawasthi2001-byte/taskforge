import { Types } from 'mongoose';

import { WORKSPACE_ROLE_RANK, type WorkspaceRole } from '@/constants/workspaceRoles.constants';
import type {
  CursorPageDto,
  WorkspaceDto,
  WorkspaceMemberDto,
} from '@/interfaces/workspace.interface';
import { workspaceActivityRepository } from '@/repositories/workspaceActivity.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { workspaceRepository } from '@/repositories/workspace.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toWorkspaceDto, toWorkspaceMemberDto } from '@/utils/workspaceMapper.util';
import type { UpdateMemberInput } from '@/validators/workspace.validators';

interface ActingMember {
  id: string;
  userId: string;
  role: WorkspaceRole;
}

export const workspaceMemberService = {
  async list(
    workspaceId: string,
    options: { cursor?: string; limit?: number; search?: string },
  ): Promise<CursorPageDto<WorkspaceMemberDto>> {
    const limit = resolveLimit(options.limit);
    const { items, nextCursor } = await workspaceMemberRepository.listForWorkspace(workspaceId, {
      cursor: options.cursor,
      limit,
      search: options.search,
    });

    return { items: items.map(toWorkspaceMemberDto), nextCursor };
  },

  async update(
    workspaceId: string,
    memberId: string,
    actor: ActingMember,
    input: UpdateMemberInput,
  ): Promise<WorkspaceMemberDto> {
    const target = await workspaceMemberRepository.findById(memberId);
    if (!target || target.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Member not found');
    }

    if (target.role === 'owner') {
      throw new ApiError(
        400,
        "The workspace owner's access can't be changed here — use transfer ownership instead",
      );
    }
    if (target._id.toString() === actor.id) {
      throw new ApiError(400, 'You cannot change your own membership');
    }

    // An actor can only act on — and grant roles up to — one rank below
    // their own. This keeps admins from suspending/managing fellow
    // admins or minting new admins; only the owner can do either.
    if (WORKSPACE_ROLE_RANK[target.role] >= WORKSPACE_ROLE_RANK[actor.role]) {
      throw new ApiError(403, 'You do not have permission to manage this member');
    }
    if (input.role && WORKSPACE_ROLE_RANK[input.role] >= WORKSPACE_ROLE_RANK[actor.role]) {
      throw new ApiError(403, 'You cannot assign a role equal to or higher than your own');
    }

    await workspaceMemberRepository.updateById(memberId, input);

    await workspaceActivityRepository.log({
      workspaceId: new Types.ObjectId(workspaceId),
      actorUserId: new Types.ObjectId(actor.userId),
      action: input.role ? 'member.role_changed' : 'member.status_changed',
      metadata: { targetUserId: target.userId.toString(), ...input },
    });

    const withUser = await workspaceMemberRepository.findByIdWithUser(memberId);
    if (!withUser) {
      throw new ApiError(404, 'Member not found');
    }

    return toWorkspaceMemberDto(withUser);
  },

  async remove(workspaceId: string, memberId: string, actor: ActingMember): Promise<void> {
    const target = await workspaceMemberRepository.findById(memberId);
    if (!target || target.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Member not found');
    }

    if (target.role === 'owner') {
      throw new ApiError(400, 'The workspace owner cannot be removed');
    }
    if (target._id.toString() === actor.id) {
      throw new ApiError(400, 'You cannot remove your own membership');
    }
    if (WORKSPACE_ROLE_RANK[target.role] >= WORKSPACE_ROLE_RANK[actor.role]) {
      throw new ApiError(403, 'You do not have permission to remove this member');
    }

    await workspaceMemberRepository.deleteById(memberId);
    await workspaceActivityRepository.log({
      workspaceId: new Types.ObjectId(workspaceId),
      actorUserId: new Types.ObjectId(actor.userId),
      action: 'member.removed',
      metadata: { targetUserId: target.userId.toString() },
    });
    // Phase 9: owner/admins learn the member left + unified feed row.
    await collabNotificationsService.onWorkspaceMemberLeft(
      workspaceId,
      target.userId.toString(),
      actor.userId,
    );
  },

  async transferOwnership(
    workspaceId: string,
    actor: ActingMember,
    targetMemberId: string,
  ): Promise<WorkspaceDto> {
    if (actor.role !== 'owner') {
      throw new ApiError(403, 'Only the workspace owner can transfer ownership');
    }

    const target = await workspaceMemberRepository.findById(targetMemberId);
    if (!target || target.workspaceId.toString() !== workspaceId) {
      throw new ApiError(404, 'Member not found');
    }
    if (target._id.toString() === actor.id) {
      throw new ApiError(400, 'You already own this workspace');
    }

    await workspaceMemberRepository.updateById(target._id, { role: 'owner' });
    await workspaceMemberRepository.updateById(actor.id, { role: 'admin' });

    const workspace = await workspaceRepository.updateById(workspaceId, { ownerId: target.userId });
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    await workspaceActivityRepository.log({
      workspaceId: new Types.ObjectId(workspaceId),
      actorUserId: new Types.ObjectId(actor.userId),
      action: 'workspace.ownership_transferred',
      metadata: { newOwnerUserId: target.userId.toString() },
    });

    return toWorkspaceDto(workspace, 'admin');
  },
};
