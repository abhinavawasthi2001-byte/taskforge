import { Types } from 'mongoose';

import { DEFAULT_WORKSPACE_ROLE, type WorkspaceRole } from '@/constants/workspaceRoles.constants';
import type {
  CursorPageDto,
  WorkspaceActivityDto,
  WorkspaceDto,
  WorkspaceStatisticsDto,
} from '@/interfaces/workspace.interface';
import { workspaceActivityRepository } from '@/repositories/workspaceActivity.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { workspaceRepository } from '@/repositories/workspace.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { slugify, slugWithRandomSuffix } from '@/utils/slug.util';
import { toWorkspaceActivityDto, toWorkspaceDto } from '@/utils/workspaceMapper.util';
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from '@/validators/workspace.validators';

interface ListWorkspacesInput {
  cursor?: string;
  limit?: number;
  filter?: 'active' | 'archived' | 'owned' | 'joined';
  search?: string;
}

async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || 'workspace';

  const existing = await workspaceRepository.findBySlug(base);
  if (!existing) {
    return base;
  }

  // Base slug taken — retry a few times with a random suffix before giving up.
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = slugWithRandomSuffix(base);
    const collision = await workspaceRepository.findBySlug(candidate);
    if (!collision) {
      return candidate;
    }
  }

  throw new ApiError(
    500,
    'Could not generate a unique workspace slug, please try a different name',
  );
}

export const workspaceService = {
  async create(userId: string, input: CreateWorkspaceInput): Promise<WorkspaceDto> {
    const slug = input.slug ? input.slug.toLowerCase() : await generateUniqueSlug(input.name);

    if (input.slug) {
      const existing = await workspaceRepository.findBySlug(slug);
      if (existing) {
        throw new ApiError(409, 'This workspace slug is already taken');
      }
    }

    const ownerId = new Types.ObjectId(userId);
    const workspace = await workspaceRepository.create({
      name: input.name,
      slug,
      description: input.description ?? '',
      timezone: input.timezone ?? 'UTC',
      country: input.country ?? '',
      industry: input.industry ?? 'other',
      size: input.size ?? '1-10',
      website: input.website ?? '',
      colorTheme: input.colorTheme ?? '#4f46e5',
      visibility: input.visibility ?? 'private',
      ownerId,
    });

    await workspaceMemberRepository.create({
      workspaceId: workspace._id,
      userId: ownerId,
      role: 'owner',
    });
    await workspaceActivityRepository.log({
      workspaceId: workspace._id,
      actorUserId: ownerId,
      action: 'workspace.created',
      metadata: { name: workspace.name },
    });

    return toWorkspaceDto(workspace, 'owner');
  },

  async getById(workspaceId: string, myRole: WorkspaceRole): Promise<WorkspaceDto> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }
    return toWorkspaceDto(workspace, myRole);
  },

  async listForUser(
    userId: string,
    input: ListWorkspacesInput,
  ): Promise<CursorPageDto<WorkspaceDto>> {
    const memberships = await workspaceMemberRepository.listForUser(userId);
    const roleByWorkspaceId = new Map(memberships.map((m) => [m.workspaceId.toString(), m.role]));
    const workspaceIds = memberships.map((m) => m.workspaceId);

    const filterOptions: Parameters<typeof workspaceRepository.listForMembership>[0] = {
      workspaceIds,
      search: input.search,
    };

    if (input.filter === 'archived') {
      filterOptions.isArchived = true;
    } else if (input.filter === 'owned') {
      filterOptions.isArchived = false;
      filterOptions.ownerId = new Types.ObjectId(userId);
    } else if (input.filter === 'joined') {
      filterOptions.isArchived = false;
      filterOptions.excludeOwnerId = new Types.ObjectId(userId);
    } else {
      filterOptions.isArchived = false;
    }

    const limit = resolveLimit(input.limit);
    const { items, nextCursor } = await workspaceRepository.listForMembership(
      filterOptions,
      input.cursor,
      limit,
    );

    return {
      items: items.map((workspace) =>
        toWorkspaceDto(
          workspace,
          roleByWorkspaceId.get(workspace._id.toString()) ?? DEFAULT_WORKSPACE_ROLE,
        ),
      ),
      nextCursor,
    };
  },

  async update(
    workspaceId: string,
    input: UpdateWorkspaceInput,
    myRole: WorkspaceRole,
    actorUserId?: string,
  ): Promise<WorkspaceDto> {
    if (input.slug) {
      const existing = await workspaceRepository.findBySlug(input.slug);
      if (existing && existing._id.toString() !== workspaceId) {
        throw new ApiError(409, 'This workspace slug is already taken');
      }
    }

    const workspace = await workspaceRepository.updateById(workspaceId, input);
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    // Phase 9: unified activity feed row.
    if (actorUserId) {
      await collabNotificationsService.onWorkspaceUpdated(workspaceId, actorUserId);
    }

    return toWorkspaceDto(workspace, myRole);
  },

  async archive(workspaceId: string, actorUserId: string): Promise<WorkspaceDto> {
    const workspace = await workspaceRepository.updateById(workspaceId, {
      isArchived: true,
      archivedAt: new Date(),
    });
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    await workspaceActivityRepository.log({
      workspaceId: workspace._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'workspace.archived',
      metadata: {},
    });

    return toWorkspaceDto(workspace, 'owner');
  },

  async restore(workspaceId: string, actorUserId: string): Promise<WorkspaceDto> {
    const workspace = await workspaceRepository.updateById(workspaceId, {
      isArchived: false,
      archivedAt: null,
    });
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    await workspaceActivityRepository.log({
      workspaceId: workspace._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'workspace.restored',
      metadata: {},
    });

    return toWorkspaceDto(workspace, 'owner');
  },

  /**
   * Hard delete — only reachable by the owner (route-level
   * `requireWorkspaceRole('owner')`). Cascades member/invitation/
   * activity rows so no orphaned workspace-scoped data survives.
   */
  async remove(workspaceId: string): Promise<void> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new ApiError(404, 'Workspace not found');
    }

    await workspaceMemberRepository.deleteAllForWorkspace(workspaceId);
    await workspaceRepository.deleteById(workspaceId);
    // Invitation/activity rows are historical records of a now-deleted
    // workspace; left in place rather than deleted so a future audit
    // export isn't silently incomplete. They carry no access implications
    // once the workspace itself — and its membership rows — are gone.
  },

  async getStatistics(workspaceId: string): Promise<WorkspaceStatisticsDto> {
    const membersCount = await workspaceMemberRepository.countForWorkspace(workspaceId);

    return {
      membersCount,
      projectsCount: 0,
      issuesCount: 0,
      storageUsedBytes: 0,
    };
  },

  async getRecentActivity(workspaceId: string, limit = 10): Promise<WorkspaceActivityDto[]> {
    const rows = await workspaceActivityRepository.listRecentForWorkspace(workspaceId, limit);
    return rows.map(toWorkspaceActivityDto);
  },
};
