import {
  IMPLICIT_VIEWER_PERMISSIONS,
  PROJECT_ROLE_PERMISSIONS,
  type ProjectRole,
} from '@/constants/projectRoles.constants';
import type {
  ProjectActivityDto,
  ProjectDto,
  ProjectLabelDto,
  ProjectMemberDto,
  ProjectPriorityDto,
  ProjectStatusDto,
  ProjectTemplateDto,
} from '@/interfaces/project.interface';
import type { IProject } from '@/models/project.model';
import type { IProjectLabel } from '@/models/projectLabel.model';
import type { IProjectPriority } from '@/models/projectPriority.model';
import type { IProjectStatus } from '@/models/projectStatus.model';
import type { IProjectTemplate } from '@/models/projectTemplate.model';
import type { ProjectActivityWithActor } from '@/repositories/projectActivity.repository';
import type { ProjectMemberWithUser } from '@/repositories/projectMember.repository';

export function toProjectDto(
  project: IProject,
  myRole: ProjectRole | null,
  memberState: { isFavorite: boolean; isPinned: boolean } = { isFavorite: false, isPinned: false },
): ProjectDto {
  return {
    id: project._id.toString(),
    workspaceId: project.workspaceId.toString(),
    name: project.name,
    key: project.key,
    slug: project.slug,
    description: project.description,
    iconUrl: project.iconUrl,
    coverImageUrl: project.coverImageUrl,
    colorTheme: project.colorTheme,
    visibility: project.visibility,
    status: project.status,
    startDate: project.startDate ? project.startDate.toISOString() : null,
    endDate: project.endDate ? project.endDate.toISOString() : null,
    defaultAssigneeId: project.defaultAssigneeId ? project.defaultAssigneeId.toString() : null,
    defaultIssueType: project.defaultIssueType,
    ownerId: project.ownerId.toString(),
    templateKey: project.templateKey,
    myRole,
    myPermissions: myRole ? PROJECT_ROLE_PERMISSIONS[myRole] : IMPLICIT_VIEWER_PERMISSIONS,
    isFavorite: memberState.isFavorite,
    isPinned: memberState.isPinned,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}

export function toProjectMemberDto(member: ProjectMemberWithUser): ProjectMemberDto {
  return {
    id: member._id.toString(),
    projectId: member.projectId.toString(),
    role: member.role,
    status: member.status,
    isFavorite: member.isFavorite,
    isPinned: member.isPinned,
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

export function toProjectLabelDto(label: IProjectLabel): ProjectLabelDto {
  return {
    id: label._id.toString(),
    projectId: label.projectId.toString(),
    name: label.name,
    color: label.color,
    description: label.description,
    usageCount: label.usageCount,
    createdAt: label.createdAt.toISOString(),
  };
}

export function toProjectStatusDto(status: IProjectStatus): ProjectStatusDto {
  return {
    id: status._id.toString(),
    projectId: status.projectId.toString(),
    name: status.name,
    color: status.color,
    category: status.category,
    order: status.order,
  };
}

export function toProjectPriorityDto(priority: IProjectPriority): ProjectPriorityDto {
  return {
    id: priority._id.toString(),
    projectId: priority.projectId.toString(),
    name: priority.name,
    color: priority.color,
    order: priority.order,
  };
}

export function toProjectActivityDto(activity: ProjectActivityWithActor): ProjectActivityDto {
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

export function toProjectTemplateDto(template: IProjectTemplate): ProjectTemplateDto {
  return {
    key: template.key,
    name: template.name,
    description: template.description,
    icon: template.icon,
    labelCount: template.labels.length,
    statusCount: template.statuses.length,
  };
}
