import { Types } from 'mongoose';

import { DEFAULT_PRIORITIES, DEFAULT_STATUSES } from '@/constants/project.constants';
import type { ProjectRole } from '@/constants/projectRoles.constants';
import type {
  ProjectDashboardDto,
  ProjectDeadlineDto,
  ProjectDto,
  ProjectHealth,
  ProjectStatisticsDto,
} from '@/interfaces/project.interface';
import type { CursorPageDto } from '@/interfaces/workspace.interface';
import type { IProject } from '@/models/project.model';
import { issueRepository } from '@/repositories/issue.repository';
import { projectActivityRepository } from '@/repositories/projectActivity.repository';
import { projectLabelRepository } from '@/repositories/projectLabel.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectPriorityRepository } from '@/repositories/projectPriority.repository';
import { projectRepository, type ProjectSort } from '@/repositories/project.repository';
import { projectStatusRepository } from '@/repositories/projectStatus.repository';
import { projectTemplateRepository } from '@/repositories/projectTemplate.repository';
import { collabNotificationsService } from '@/services/collabNotifications.service';
import { ApiError } from '@/utils/ApiError.util';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toProjectActivityDto, toProjectDto, toProjectMemberDto } from '@/utils/projectMapper.util';
import { slugify, slugWithRandomSuffix } from '@/utils/slug.util';
import type {
  CreateProjectInput,
  DuplicateProjectInput,
  UpdateProjectInput,
} from '@/validators/project.validators';

export type ProjectListFilter =
  'all' | 'my' | 'favorites' | 'pinned' | 'active' | 'planning' | 'completed' | 'archived';

interface ListProjectsInput {
  cursor?: string;
  limit?: number;
  filter?: ProjectListFilter;
  sort?: ProjectSort;
  search?: string;
}

function deriveKeyFromName(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return 'PRJ';
  }
  if (words.length === 1) {
    const letters = words[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    return letters.slice(0, 4) || 'PRJ';
  }
  const initials = words
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  return initials.slice(0, 6) || 'PRJ';
}

async function generateUniqueKey(
  workspaceId: string,
  name: string,
  requested?: string,
): Promise<string> {
  if (requested) {
    const existing = await projectRepository.findByWorkspaceAndKey(workspaceId, requested);
    if (existing) {
      throw new ApiError(409, 'This project key is already taken in this workspace');
    }
    return requested.toUpperCase();
  }

  const base = deriveKeyFromName(name);
  const existing = await projectRepository.findByWorkspaceAndKey(workspaceId, base);
  if (!existing) {
    return base;
  }

  for (let attempt = 2; attempt <= 20; attempt += 1) {
    const candidate = `${base}${attempt}`.slice(0, 10);
    const collision = await projectRepository.findByWorkspaceAndKey(workspaceId, candidate);
    if (!collision) {
      return candidate;
    }
  }

  throw new ApiError(500, 'Could not generate a unique project key, please choose one manually');
}

async function generateUniqueSlug(
  workspaceId: string,
  name: string,
  requested?: string,
): Promise<string> {
  if (requested) {
    const existing = await projectRepository.findByWorkspaceAndSlug(workspaceId, requested);
    if (existing) {
      throw new ApiError(409, 'This project slug is already taken in this workspace');
    }
    return requested.toLowerCase();
  }

  const base = slugify(name) || 'project';
  const existing = await projectRepository.findByWorkspaceAndSlug(workspaceId, base);
  if (!existing) {
    return base;
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = slugWithRandomSuffix(base);
    const collision = await projectRepository.findByWorkspaceAndSlug(workspaceId, candidate);
    if (!collision) {
      return candidate;
    }
  }

  throw new ApiError(500, 'Could not generate a unique project slug, please try a different name');
}

/** Seeds labels/statuses/priorities from the chosen template, or the global defaults for a blank project. */
async function seedProjectStructure(
  projectId: Types.ObjectId,
  templateKey?: string,
): Promise<void> {
  const template = templateKey ? await projectTemplateRepository.findByKey(templateKey) : null;

  const labels = template?.labels ?? [];
  const statuses = template?.statuses ?? DEFAULT_STATUSES;
  const priorities = template?.priorities ?? DEFAULT_PRIORITIES;

  await Promise.all([
    projectLabelRepository.createMany(
      labels.map((label) => ({ projectId, name: label.name, color: label.color })),
    ),
    projectStatusRepository.createMany(
      statuses.map((status) => ({
        projectId,
        name: status.name,
        color: status.color,
        category: status.category,
        order: status.order,
      })),
    ),
    projectPriorityRepository.createMany(
      priorities.map((priority) => ({
        projectId,
        name: priority.name,
        color: priority.color,
        order: priority.order,
      })),
    ),
  ]);
}

/**
 * Placeholder heuristic until Phase 5's issue completion rate can drive
 * this for real: completed projects are always on track; an active
 * project past its end date is off track; one closing within a week is
 * at risk; everything else (including projects with no end date) reads
 * as on track.
 */
function computeHealth(project: Pick<IProject, 'status' | 'endDate'>): ProjectHealth {
  if (project.status === 'completed' || !project.endDate) {
    return 'on_track';
  }

  const daysRemaining = (project.endDate.getTime() - Date.now()) / 86_400_000;

  if (daysRemaining < 0 && project.status === 'active') {
    return 'off_track';
  }
  if (daysRemaining >= 0 && daysRemaining <= 7 && project.status === 'active') {
    return 'at_risk';
  }
  return 'on_track';
}

function upcomingDeadlines(project: Pick<IProject, 'endDate' | 'name'>): ProjectDeadlineDto[] {
  if (!project.endDate || project.endDate.getTime() < Date.now()) {
    return [];
  }
  return [{ label: `${project.name} due`, dueDate: project.endDate.toISOString() }];
}

export const projectService = {
  async create(userId: string, input: CreateProjectInput): Promise<ProjectDto> {
    const key = await generateUniqueKey(input.workspaceId, input.name, input.key);
    const slug = await generateUniqueSlug(input.workspaceId, input.name, input.slug);
    const ownerId = new Types.ObjectId(userId);
    const workspaceId = new Types.ObjectId(input.workspaceId);

    const project = await projectRepository.create({
      workspaceId,
      name: input.name,
      key,
      slug,
      description: input.description ?? '',
      visibility: input.visibility ?? 'private',
      colorTheme: input.colorTheme,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
      defaultIssueType: input.defaultIssueType ?? 'task',
      ownerId,
      templateKey: input.templateKey ?? null,
    });

    await projectMemberRepository.create({
      projectId: project._id,
      workspaceId,
      userId: ownerId,
      role: 'owner',
    });
    await seedProjectStructure(project._id, input.templateKey);
    await projectActivityRepository.log({
      projectId: project._id,
      actorUserId: ownerId,
      action: 'project.created',
      metadata: { name: project.name, key: project.key },
    });

    return toProjectDto(project, 'owner');
  },

  async getById(
    projectId: string,
    myRole: ProjectRole | null,
    memberState: { isFavorite: boolean; isPinned: boolean },
  ): Promise<ProjectDto> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }
    return toProjectDto(project, myRole, memberState);
  },

  async listForUser(
    userId: string,
    workspaceId: string,
    input: ListProjectsInput,
  ): Promise<CursorPageDto<ProjectDto>> {
    const memberships = await projectMemberRepository.listForUserInWorkspace(userId, workspaceId);
    const membershipByProjectId = new Map(memberships.map((m) => [m.projectId.toString(), m]));

    const limit = resolveLimit(input.limit);
    const sort = input.sort ?? 'recent_created';
    const workspaceObjectId = new Types.ObjectId(workspaceId);

    let idsIn: Types.ObjectId[] | undefined;
    let status: UpdateProjectInput['status'] | undefined;

    if (input.filter === 'my') {
      idsIn = memberships.map((m) => m.projectId);
    } else if (input.filter === 'favorites') {
      idsIn = memberships.filter((m) => m.isFavorite).map((m) => m.projectId);
    } else if (input.filter === 'pinned') {
      idsIn = memberships.filter((m) => m.isPinned).map((m) => m.projectId);
    } else if (input.filter && input.filter !== 'all') {
      status = input.filter;
    }

    const { items, nextCursor } = await projectRepository.list(
      {
        workspaceId: workspaceObjectId,
        idsIn,
        visibleOrMemberOf: idsIn ? undefined : memberships.map((m) => m.projectId),
        status,
        search: input.search,
      },
      input.cursor,
      limit,
      sort,
    );

    return {
      items: items.map((project) => {
        const membership = membershipByProjectId.get(project._id.toString());
        return toProjectDto(project, membership?.role ?? null, {
          isFavorite: membership?.isFavorite ?? false,
          isPinned: membership?.isPinned ?? false,
        });
      }),
      nextCursor,
    };
  },

  async update(
    projectId: string,
    input: UpdateProjectInput,
    myRole: ProjectRole | null,
    memberState: { isFavorite: boolean; isPinned: boolean },
  ): Promise<ProjectDto> {
    if (input.slug) {
      const project = await projectRepository.findById(projectId);
      if (!project) {
        throw new ApiError(404, 'Project not found');
      }
      const existing = await projectRepository.findByWorkspaceAndSlug(
        project.workspaceId,
        input.slug,
      );
      if (existing && existing._id.toString() !== projectId) {
        throw new ApiError(409, 'This project slug is already taken in this workspace');
      }
    }

    const update: Record<string, unknown> = { ...input };
    if (input.startDate !== undefined) {
      update.startDate = input.startDate ? new Date(input.startDate) : null;
    }
    if (input.endDate !== undefined) {
      update.endDate = input.endDate ? new Date(input.endDate) : null;
    }
    if (input.defaultAssigneeId !== undefined) {
      update.defaultAssigneeId = input.defaultAssigneeId || null;
    }

    const project = await projectRepository.updateById(projectId, update);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    await projectActivityRepository.log({
      projectId: project._id,
      actorUserId: new Types.ObjectId(project.ownerId),
      action: 'project.updated',
      metadata: { fields: Object.keys(input) },
    });
    // Phase 9: unified activity feed row (same actor choice as the
    // per-project log above).
    await collabNotificationsService.onProjectUpdated(project, project.ownerId.toString());

    return toProjectDto(project, myRole, memberState);
  },

  async archive(projectId: string, actorUserId: string): Promise<ProjectDto> {
    const project = await projectRepository.updateById(projectId, { status: 'archived' });
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    await projectActivityRepository.log({
      projectId: project._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'project.archived',
      metadata: {},
    });

    return toProjectDto(project, 'owner');
  },

  async restore(projectId: string, actorUserId: string): Promise<ProjectDto> {
    const project = await projectRepository.updateById(projectId, { status: 'active' });
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    await projectActivityRepository.log({
      projectId: project._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'project.restored',
      metadata: {},
    });

    return toProjectDto(project, 'owner');
  },

  /**
   * Hard delete — route-level `requireProjectRole('owner')`. Cascades
   * member/label/status/priority rows; activity is left in place as a
   * historical record, same reasoning as Phase 3's workspace deletion.
   */
  async remove(projectId: string): Promise<void> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    await Promise.all([
      projectMemberRepository.deleteAllForProject(projectId),
      projectLabelRepository.deleteAllForProject(projectId),
      projectStatusRepository.deleteAllForProject(projectId),
      projectPriorityRepository.deleteAllForProject(projectId),
    ]);
    await projectRepository.deleteById(projectId);
  },

  /**
   * Copies profile fields, labels, statuses, and priorities into a new
   * project owned by the duplicator — NOT members or issues. "Duplicate"
   * and "Clone" in the spec's action list are the same operation; there's
   * only one endpoint, so there's only one implementation.
   */
  async duplicate(
    projectId: string,
    userId: string,
    input: DuplicateProjectInput,
  ): Promise<ProjectDto> {
    const source = await projectRepository.findById(projectId);
    if (!source) {
      throw new ApiError(404, 'Project not found');
    }

    const name = input.name ?? `${source.name} (Copy)`;
    const key = await generateUniqueKey(source.workspaceId.toString(), name);
    const slug = await generateUniqueSlug(source.workspaceId.toString(), name);
    const ownerId = new Types.ObjectId(userId);

    const copy = await projectRepository.create({
      workspaceId: source.workspaceId,
      name,
      key,
      slug,
      description: source.description,
      visibility: source.visibility,
      colorTheme: source.colorTheme,
      defaultIssueType: source.defaultIssueType,
      ownerId,
      templateKey: source.templateKey,
    });

    await projectMemberRepository.create({
      projectId: copy._id,
      workspaceId: source.workspaceId,
      userId: ownerId,
      role: 'owner',
    });

    const [labels, statuses, priorities] = await Promise.all([
      projectLabelRepository.listForProject(projectId),
      projectStatusRepository.listForProject(projectId),
      projectPriorityRepository.listForProject(projectId),
    ]);

    await Promise.all([
      projectLabelRepository.createMany(
        labels.map((label) => ({
          projectId: copy._id,
          name: label.name,
          color: label.color,
          description: label.description,
        })),
      ),
      projectStatusRepository.createMany(
        statuses.map((status) => ({
          projectId: copy._id,
          name: status.name,
          color: status.color,
          category: status.category,
          order: status.order,
        })),
      ),
      projectPriorityRepository.createMany(
        priorities.map((priority) => ({
          projectId: copy._id,
          name: priority.name,
          color: priority.color,
          order: priority.order,
        })),
      ),
    ]);

    await projectActivityRepository.log({
      projectId: copy._id,
      actorUserId: ownerId,
      action: 'project.created',
      metadata: { name: copy.name, key: copy.key, duplicatedFrom: source._id.toString() },
    });

    return toProjectDto(copy, 'owner');
  },

  async toggleFavorite(projectMemberId: string): Promise<{ isFavorite: boolean }> {
    const member = await projectMemberRepository.findById(projectMemberId);
    if (!member) {
      throw new ApiError(404, 'Project membership not found');
    }
    const updated = await projectMemberRepository.updateById(projectMemberId, {
      isFavorite: !member.isFavorite,
    });
    return { isFavorite: updated?.isFavorite ?? false };
  },

  async togglePin(projectMemberId: string): Promise<{ isPinned: boolean }> {
    const member = await projectMemberRepository.findById(projectMemberId);
    if (!member) {
      throw new ApiError(404, 'Project membership not found');
    }
    const updated = await projectMemberRepository.updateById(projectMemberId, {
      isPinned: !member.isPinned,
    });
    return { isPinned: updated?.isPinned ?? false };
  },

  /** `totalIssues`/`completedIssues`/`openIssues`/`overdueIssues` were 0 placeholders until Phase 5's Issue model existed — now backed by `issueRepository.getStatsForProject`. */
  async getStatistics(projectId: string): Promise<ProjectStatisticsDto> {
    const [membersCount, issueStats] = await Promise.all([
      projectMemberRepository.countForProject(projectId),
      issueRepository.getStatsForProject(projectId),
    ]);
    return {
      membersCount,
      totalIssues: issueStats.total,
      completedIssues: issueStats.completed,
      openIssues: issueStats.open,
      overdueIssues: issueStats.overdue,
    };
  },

  async getRecentActivity(projectId: string, limit = 10) {
    const rows = await projectActivityRepository.listRecentForProject(projectId, limit);
    return rows.map(toProjectActivityDto);
  },

  async getDashboard(
    projectId: string,
    myRole: ProjectRole | null,
    memberState: { isFavorite: boolean; isPinned: boolean },
  ): Promise<ProjectDashboardDto> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    const [membersCount, activityRows, recentMembersPage, issueStats] = await Promise.all([
      projectMemberRepository.countForProject(projectId),
      projectActivityRepository.listRecentForProject(projectId, 8),
      projectMemberRepository.listForProject(projectId, { limit: 5 }),
      issueRepository.getStatsForProject(projectId),
    ]);

    return {
      project: toProjectDto(project, myRole, memberState),
      statistics: {
        membersCount,
        totalIssues: issueStats.total,
        completedIssues: issueStats.completed,
        openIssues: issueStats.open,
        overdueIssues: issueStats.overdue,
      },
      health: computeHealth(project),
      recentActivity: activityRows.map(toProjectActivityDto),
      recentMembers: recentMembersPage.items.map(toProjectMemberDto),
      upcomingDeadlines: upcomingDeadlines(project),
      sprintProgress: null,
    };
  },
};
