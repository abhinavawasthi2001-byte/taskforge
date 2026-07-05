import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  CursorPage,
  InviteSummary,
  Workspace,
  WorkspaceActivity,
  WorkspaceInvitation,
  WorkspaceInviteLink,
  WorkspaceListFilter,
  WorkspaceMember,
  WorkspaceStatistics,
} from '@/types/workspace.types';
import type {
  CreateInviteLinkFormValues,
  CreateWorkspaceFormValues,
  InviteMembersFormValues,
  UpdateMemberFormValues,
  UpdateWorkspaceFormValues,
} from '@/validators/workspace.schemas';

export interface ListWorkspacesParams {
  cursor?: string;
  limit?: number;
  filter?: WorkspaceListFilter;
  search?: string;
}

export interface ListMembersParams {
  cursor?: string;
  limit?: number;
  search?: string;
}

export interface ListInvitationsParams {
  cursor?: string;
  limit?: number;
  status?: string;
  search?: string;
}

/** All /api/workspaces calls live here — components/hooks never touch axios. */
export const workspaceApi = {
  async list(params: ListWorkspacesParams = {}): Promise<CursorPage<Workspace>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Workspace>>>(
      '/workspaces',
      { params },
    );
    return data.data!;
  },

  async create(values: CreateWorkspaceFormValues): Promise<Workspace> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ workspace: Workspace }>>(
      '/workspaces',
      values,
    );
    return data.data!.workspace;
  },

  async getById(id: string): Promise<Workspace> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}`,
    );
    return data.data!.workspace;
  },

  async update(id: string, values: Partial<UpdateWorkspaceFormValues>): Promise<Workspace> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}`,
      values,
    );
    return data.data!.workspace;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/workspaces/${id}`);
  },

  async archive(id: string): Promise<Workspace> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}/archive`,
    );
    return data.data!.workspace;
  },

  async restore(id: string): Promise<Workspace> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}/restore`,
    );
    return data.data!.workspace;
  },

  async getStatistics(id: string): Promise<WorkspaceStatistics> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ statistics: WorkspaceStatistics }>>(
      `/workspaces/${id}/statistics`,
    );
    return data.data!.statistics;
  },

  async getActivity(id: string, limit = 10): Promise<WorkspaceActivity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ activity: WorkspaceActivity[] }>>(
      `/workspaces/${id}/activity`,
      { params: { limit } },
    );
    return data.data!.activity;
  },

  async uploadLogo(id: string, file: Blob): Promise<Workspace> {
    const formData = new FormData();
    formData.append('logo', file, 'logo.png');
    const { data } = await httpClient.post<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}/logo`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.workspace;
  },

  async deleteLogo(id: string): Promise<Workspace> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}/logo`,
    );
    return data.data!.workspace;
  },

  async uploadCover(id: string, file: Blob): Promise<Workspace> {
    const formData = new FormData();
    formData.append('cover', file, 'cover.png');
    const { data } = await httpClient.post<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}/cover`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.workspace;
  },

  async deleteCover(id: string): Promise<Workspace> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${id}/cover`,
    );
    return data.data!.workspace;
  },

  async listMembers(
    id: string,
    params: ListMembersParams = {},
  ): Promise<CursorPage<WorkspaceMember>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<WorkspaceMember>>>(
      `/workspaces/${id}/members`,
      { params },
    );
    return data.data!;
  },

  async updateMember(
    workspaceId: string,
    memberId: string,
    values: UpdateMemberFormValues,
  ): Promise<WorkspaceMember> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ member: WorkspaceMember }>>(
      `/workspaces/${workspaceId}/members/${memberId}`,
      values,
    );
    return data.data!.member;
  },

  async removeMember(workspaceId: string, memberId: string): Promise<void> {
    await httpClient.delete(`/workspaces/${workspaceId}/members/${memberId}`);
  },

  async transferOwnership(workspaceId: string, memberId: string): Promise<Workspace> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ workspace: Workspace }>>(
      `/workspaces/${workspaceId}/transfer-ownership`,
      { memberId },
    );
    return data.data!.workspace;
  },

  async inviteMembers(id: string, values: InviteMembersFormValues): Promise<InviteSummary> {
    const { data } = await httpClient.post<ApiSuccessResponse<InviteSummary>>(
      `/workspaces/${id}/invite`,
      values,
    );
    return data.data!;
  },

  async listInvitations(
    id: string,
    params: ListInvitationsParams = {},
  ): Promise<CursorPage<WorkspaceInvitation>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<WorkspaceInvitation>>>(
      `/workspaces/${id}/invitations`,
      { params },
    );
    return data.data!;
  },

  async resendInvitation(invitationId: string): Promise<WorkspaceInvitation> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ invitation: WorkspaceInvitation }>>(
      `/workspaces/invitations/${invitationId}/resend`,
    );
    return data.data!.invitation;
  },

  async cancelInvitation(invitationId: string): Promise<void> {
    await httpClient.delete(`/workspaces/invitations/${invitationId}`);
  },

  async acceptInvitation(token: string): Promise<WorkspaceMember> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ member: WorkspaceMember }>>(
      `/workspaces/invitations/${token}/accept`,
    );
    return data.data!.member;
  },

  async rejectInvitation(token: string): Promise<void> {
    await httpClient.post(`/workspaces/invitations/${token}/reject`);
  },

  async createInviteLink(
    id: string,
    values: CreateInviteLinkFormValues,
  ): Promise<WorkspaceInviteLink> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ link: WorkspaceInviteLink }>>(
      `/workspaces/${id}/invite-link`,
      values,
    );
    return data.data!.link;
  },

  async joinViaLink(token: string): Promise<WorkspaceMember> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ member: WorkspaceMember }>>(
      `/workspaces/join/${token}`,
    );
    return data.data!.member;
  },
};
