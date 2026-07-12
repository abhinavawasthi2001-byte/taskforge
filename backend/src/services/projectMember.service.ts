import { Types } from 'mongoose';

import { PROJECT_ROLE_RANK, type ProjectRole } from '@/constants/projectRoles.constants';
import type { ProjectDto, ProjectMemberDto } from '@/interfaces/project.interface';
import type { CursorPageDto } from '@/interfaces/workspace.interface';
import { projectActivityRepository } from '@/repositories/projectActivity.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toProjectDto, toProjectMemberDto } from '@/utils/projectMapper.util';
import type {
  AddProjectMemberInput,
  UpdateProjectMemberInput,
} from '@/validators/project.validators';

interface ActingMember {
  id: string;
  userId: string;
  role: ProjectRole;
}

export const projectMemberService = {
  async list(
    projectId: string,
    options: { cursor?: string; limit?: number; search?: string },
  ): Promise<CursorPageDto<ProjectMemberDto>> {
    const limit = resolveLimit(options.limit);
    const { items, nextCursor } = await projectMemberRepository.listForProject(projectId, {
      cursor: options.cursor,
      limit,
      search: options.search,
    });

    return { items: items.map(toProjectMemberDto), nextCursor };
  },

  /**
   * Unlike Workspace membership, adding a project member has no
   * invitation step: `input.userId` must already be a member of the
   * project's workspace, so bringing them into the project is immediate.
   * A best-effort email lets them know — see `email.service.ts`.
   */
  async add(
    projectId: string,
    actorUserId: string,
    input: AddProjectMemberInput,
  ): Promise<ProjectMemberDto> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
      project.workspaceId,
      input.userId,
    );
    if (!workspaceMembership) {
      throw new ApiError(422, 'This user must be a member of the workspace first');
    }

    const existing = await projectMemberRepository.findByProjectAndUser(projectId, input.userId);
    if (existing) {
      throw new ApiError(409, 'This user is already a member of the project');
    }

    const member = await projectMemberRepository.create({
      projectId: project._id,
      workspaceId: project.workspaceId,
      userId: new Types.ObjectId(input.userId),
      role: input.role,
      invitedBy: new Types.ObjectId(actorUserId),
    });

    await projectActivityRepository.log({
      projectId: project._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'member.added',
      metadata: { targetUserId: input.userId, role: input.role },
    });

    const withUser = await projectMemberRepository.findByIdWithUser(member._id);
    if (!withUser) {
      throw new ApiError(404, 'Member not found');
    }

    // Phase 9: replaces the Phase 4 direct email — the added user now gets
    // the full preference-gated channel set, plus a unified feed row.
    await collabNotificationsService.onProjectMemberAdded(project, input.userId, actorUserId);

    return toProjectMemberDto(withUser);
  },

  async update(
    projectId: string,
    memberId: string,
    actor: ActingMember,
    input: UpdateProjectMemberInput,
  ): Promise<ProjectMemberDto> {
    const target = await projectMemberRepository.findById(memberId);
    if (!target || target.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Member not found');
    }

    if (target.role === 'owner') {
      throw new ApiError(
        400,
        "The project owner's access can't be changed here — use transfer ownership instead",
      );
    }
    if (target._id.toString() === actor.id) {
      throw new ApiError(400, 'You cannot change your own membership');
    }
    if (PROJECT_ROLE_RANK[target.role] >= PROJECT_ROLE_RANK[actor.role]) {
      throw new ApiError(403, 'You do not have permission to manage this member');
    }
    if (input.role && PROJECT_ROLE_RANK[input.role] >= PROJECT_ROLE_RANK[actor.role]) {
      throw new ApiError(403, 'You cannot assign a role equal to or higher than your own');
    }

    await projectMemberRepository.updateById(memberId, input);

    await projectActivityRepository.log({
      projectId: new Types.ObjectId(projectId),
      actorUserId: new Types.ObjectId(actor.userId),
      action: input.role ? 'member.role_changed' : 'member.status_changed',
      metadata: { targetUserId: target.userId.toString(), ...input },
    });

    const withUser = await projectMemberRepository.findByIdWithUser(memberId);
    if (!withUser) {
      throw new ApiError(404, 'Member not found');
    }

    return toProjectMemberDto(withUser);
  },

  async remove(projectId: string, memberId: string, actor: ActingMember): Promise<void> {
    const target = await projectMemberRepository.findById(memberId);
    if (!target || target.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Member not found');
    }

    if (target.role === 'owner') {
      throw new ApiError(400, 'The project owner cannot be removed');
    }
    if (target._id.toString() === actor.id) {
      throw new ApiError(400, 'You cannot remove your own membership');
    }
    if (PROJECT_ROLE_RANK[target.role] >= PROJECT_ROLE_RANK[actor.role]) {
      throw new ApiError(403, 'You do not have permission to remove this member');
    }

    await projectMemberRepository.deleteById(memberId);
    await projectActivityRepository.log({
      projectId: new Types.ObjectId(projectId),
      actorUserId: new Types.ObjectId(actor.userId),
      action: 'member.removed',
      metadata: { targetUserId: target.userId.toString() },
    });

    // Phase 9: notify the removed user + unified feed row.
    const project = await projectRepository.findById(projectId);
    if (project) {
      await collabNotificationsService.onProjectMemberRemoved(
        project,
        target.userId.toString(),
        actor.userId,
      );
    }
  },

  async transferOwnership(
    projectId: string,
    actor: ActingMember,
    targetMemberId: string,
  ): Promise<ProjectDto> {
    if (actor.role !== 'owner') {
      throw new ApiError(403, 'Only the project owner can transfer ownership');
    }

    const target = await projectMemberRepository.findById(targetMemberId);
    if (!target || target.projectId.toString() !== projectId) {
      throw new ApiError(404, 'Member not found');
    }
    if (target._id.toString() === actor.id) {
      throw new ApiError(400, 'You already own this project');
    }

    await projectMemberRepository.updateById(target._id, { role: 'owner' });
    await projectMemberRepository.updateById(actor.id, { role: 'manager' });

    const project = await projectRepository.updateById(projectId, { ownerId: target.userId });
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    await projectActivityRepository.log({
      projectId: new Types.ObjectId(projectId),
      actorUserId: new Types.ObjectId(actor.userId),
      action: 'project.ownership_transferred',
      metadata: { newOwnerUserId: target.userId.toString() },
    });

    return toProjectDto(project, 'manager');
  },
};
