import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  CursorPage,
  Project,
  ProjectActivity,
  ProjectDashboard,
  ProjectLabel,
  ProjectListFilter,
  ProjectMember,
  ProjectPriority,
  ProjectSort,
  ProjectStatusItem,
  ProjectTemplate,
  ProjectVersion,
} from '@/types/project.types';
import type {
  AddProjectMemberFormValues,
  CreateProjectFormValues,
  CreateProjectLabelFormValues,
  CreateProjectPriorityFormValues,
  CreateProjectStatusFormValues,
  CreateVersionFormValues,
  DuplicateProjectFormValues,
  UpdateProjectFormValues,
  UpdateProjectLabelFormValues,
  UpdateProjectMemberFormValues,
  UpdateProjectPriorityFormValues,
  UpdateProjectStatusFormValues,
  UpdateVersionFormValues,
} from '@/validators/project.schemas';

export interface ListProjectsParams {
  workspaceId: string;
  cursor?: string;
  limit?: number;
  filter?: ProjectListFilter;
  sort?: ProjectSort;
  search?: string;
}

export interface ListProjectMembersParams {
  cursor?: string;
  limit?: number;
  search?: string;
}

/** All /api/projects (+ /api/project-templates) calls live here — components/hooks never touch axios. */
export const projectApi = {
  async list(params: ListProjectsParams): Promise<CursorPage<Project>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Project>>>('/projects', {
      params,
    });
    return data.data!;
  },

  async create(values: CreateProjectFormValues): Promise<Project> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      '/projects',
      values,
    );
    return data.data!.project;
  },

  async getById(id: string): Promise<Project> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}`,
    );
    return data.data!.project;
  },

  async update(id: string, values: Partial<UpdateProjectFormValues>): Promise<Project> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}`,
      values,
    );
    return data.data!.project;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/projects/${id}`);
  },

  async archive(id: string): Promise<Project> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/archive`,
    );
    return data.data!.project;
  },

  async restore(id: string): Promise<Project> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/restore`,
    );
    return data.data!.project;
  },

  async duplicate(id: string, values: DuplicateProjectFormValues): Promise<Project> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/duplicate`,
      values,
    );
    return data.data!.project;
  },

  async toggleFavorite(id: string): Promise<{ isFavorite: boolean }> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ isFavorite: boolean }>>(
      `/projects/${id}/favorite`,
    );
    return data.data!;
  },

  async togglePin(id: string): Promise<{ isPinned: boolean }> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ isPinned: boolean }>>(
      `/projects/${id}/pin`,
    );
    return data.data!;
  },

  async getDashboard(id: string): Promise<ProjectDashboard> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ dashboard: ProjectDashboard }>>(
      `/projects/${id}/dashboard`,
    );
    return data.data!.dashboard;
  },

  async getActivity(id: string, limit = 10): Promise<ProjectActivity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ activity: ProjectActivity[] }>>(
      `/projects/${id}/activity`,
      { params: { limit } },
    );
    return data.data!.activity;
  },

  async uploadIcon(id: string, file: Blob): Promise<Project> {
    const formData = new FormData();
    formData.append('icon', file, 'icon.png');
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/icon`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.project;
  },

  async deleteIcon(id: string): Promise<Project> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/icon`,
    );
    return data.data!.project;
  },

  async uploadCover(id: string, file: Blob): Promise<Project> {
    const formData = new FormData();
    formData.append('cover', file, 'cover.png');
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/cover`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.project;
  },

  async deleteCover(id: string): Promise<Project> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${id}/cover`,
    );
    return data.data!.project;
  },

  async listMembers(
    id: string,
    params: ListProjectMembersParams = {},
  ): Promise<CursorPage<ProjectMember>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<ProjectMember>>>(
      `/projects/${id}/members`,
      { params },
    );
    return data.data!;
  },

  async addMember(id: string, values: AddProjectMemberFormValues): Promise<ProjectMember> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ member: ProjectMember }>>(
      `/projects/${id}/members`,
      values,
    );
    return data.data!.member;
  },

  async updateMember(
    projectId: string,
    memberId: string,
    values: UpdateProjectMemberFormValues,
  ): Promise<ProjectMember> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ member: ProjectMember }>>(
      `/projects/${projectId}/members/${memberId}`,
      values,
    );
    return data.data!.member;
  },

  async removeMember(projectId: string, memberId: string): Promise<void> {
    await httpClient.delete(`/projects/${projectId}/members/${memberId}`);
  },

  async transferOwnership(projectId: string, memberId: string): Promise<Project> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ project: Project }>>(
      `/projects/${projectId}/transfer-ownership`,
      { memberId },
    );
    return data.data!.project;
  },

  async listLabels(id: string): Promise<ProjectLabel[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ labels: ProjectLabel[] }>>(
      `/projects/${id}/labels`,
    );
    return data.data!.labels;
  },

  async createLabel(id: string, values: CreateProjectLabelFormValues): Promise<ProjectLabel> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ label: ProjectLabel }>>(
      `/projects/${id}/labels`,
      values,
    );
    return data.data!.label;
  },

  async updateLabel(
    projectId: string,
    labelId: string,
    values: UpdateProjectLabelFormValues,
  ): Promise<ProjectLabel> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ label: ProjectLabel }>>(
      `/projects/${projectId}/labels/${labelId}`,
      values,
    );
    return data.data!.label;
  },

  async deleteLabel(projectId: string, labelId: string): Promise<void> {
    await httpClient.delete(`/projects/${projectId}/labels/${labelId}`);
  },

  async listStatuses(id: string): Promise<ProjectStatusItem[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ statuses: ProjectStatusItem[] }>>(
      `/projects/${id}/statuses`,
    );
    return data.data!.statuses;
  },

  async createStatus(
    id: string,
    values: CreateProjectStatusFormValues,
  ): Promise<ProjectStatusItem> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ status: ProjectStatusItem }>>(
      `/projects/${id}/statuses`,
      values,
    );
    return data.data!.status;
  },

  async updateStatus(
    projectId: string,
    statusId: string,
    values: UpdateProjectStatusFormValues,
  ): Promise<ProjectStatusItem> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ status: ProjectStatusItem }>>(
      `/projects/${projectId}/statuses/${statusId}`,
      values,
    );
    return data.data!.status;
  },

  async deleteStatus(projectId: string, statusId: string): Promise<void> {
    await httpClient.delete(`/projects/${projectId}/statuses/${statusId}`);
  },

  async listPriorities(id: string): Promise<ProjectPriority[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ priorities: ProjectPriority[] }>>(
      `/projects/${id}/priorities`,
    );
    return data.data!.priorities;
  },

  async createPriority(
    id: string,
    values: CreateProjectPriorityFormValues,
  ): Promise<ProjectPriority> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ priority: ProjectPriority }>>(
      `/projects/${id}/priorities`,
      values,
    );
    return data.data!.priority;
  },

  async updatePriority(
    projectId: string,
    priorityId: string,
    values: UpdateProjectPriorityFormValues,
  ): Promise<ProjectPriority> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ priority: ProjectPriority }>>(
      `/projects/${projectId}/priorities/${priorityId}`,
      values,
    );
    return data.data!.priority;
  },

  async deletePriority(projectId: string, priorityId: string): Promise<void> {
    await httpClient.delete(`/projects/${projectId}/priorities/${priorityId}`);
  },

  async listVersions(id: string): Promise<ProjectVersion[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ versions: ProjectVersion[] }>>(
      `/projects/${id}/versions`,
    );
    return data.data!.versions;
  },

  async createVersion(id: string, values: CreateVersionFormValues): Promise<ProjectVersion> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ version: ProjectVersion }>>(
      `/projects/${id}/versions`,
      values,
    );
    return data.data!.version;
  },

  async updateVersion(
    projectId: string,
    versionId: string,
    values: UpdateVersionFormValues,
  ): Promise<ProjectVersion> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ version: ProjectVersion }>>(
      `/projects/${projectId}/versions/${versionId}`,
      values,
    );
    return data.data!.version;
  },

  async deleteVersion(projectId: string, versionId: string): Promise<void> {
    await httpClient.delete(`/projects/${projectId}/versions/${versionId}`);
  },

  async listTemplates(): Promise<ProjectTemplate[]> {
    const { data } =
      await httpClient.get<ApiSuccessResponse<{ templates: ProjectTemplate[] }>>(
        '/project-templates',
      );
    return data.data!.templates;
  },
};
