import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  Sprint,
  SprintDashboardData,
  BurndownResult,
  BurnupResult,
  ProjectVelocityStats,
  SprintRetrospective,
  SprintStandup,
  Version,
  Release,
  ReleaseNote,
} from '@/types/sprint.types';

export const sprintApi = {
  // ── Sprints ────────────────────────────────────────────────────────────────

  async list(projectId: string): Promise<Sprint[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Sprint[] }>>('/sprints', {
      params: { projectId },
    });
    return data.data!.items;
  },

  async create(payload: Partial<Sprint>): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>('/sprints', payload);
    return data.data!.sprint;
  },

  async get(id: string): Promise<Sprint> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ sprint: Sprint }>>(`/sprints/${id}`);
    return data.data!.sprint;
  },

  async update(id: string, payload: Partial<Sprint>): Promise<Sprint> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ sprint: Sprint }>>(`/sprints/${id}`, payload);
    return data.data!.sprint;
  },

  async delete(id: string): Promise<void> {
    await httpClient.delete(`/sprints/${id}`);
  },

  async start(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(`/sprints/${id}/start`);
    return data.data!.sprint;
  },

  async complete(id: string, incompleteTargetSprintId?: string | null): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}/complete`,
      { incompleteTargetSprintId },
    );
    return data.data!.sprint;
  },

  async reopen(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(`/sprints/${id}/reopen`);
    return data.data!.sprint;
  },

  async cancel(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(`/sprints/${id}/cancel`);
    return data.data!.sprint;
  },

  async addIssues(id: string, issueIds: string[]): Promise<void> {
    await httpClient.post(`/sprints/${id}/issues`, { issueIds });
  },

  async removeIssue(id: string, issueId: string): Promise<void> {
    await httpClient.delete(`/sprints/${id}/issues/${issueId}`);
  },

  // ── Sprints Analytics & Dashboard ──────────────────────────────────────────

  async getDashboard(id: string): Promise<SprintDashboardData> {
    const { data } = await httpClient.get<ApiSuccessResponse<SprintDashboardData>>(`/sprints/${id}/dashboard`);
    return data.data!;
  },

  async getBurndown(id: string): Promise<BurndownResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<BurndownResult>>(`/sprints/${id}/burndown`);
    return data.data!;
  },

  async getBurnup(id: string): Promise<BurnupResult> {
    const { data } = await httpClient.get<ApiSuccessResponse<BurnupResult>>(`/sprints/${id}/burnup`);
    return data.data!;
  },

  async getVelocity(id: string): Promise<ProjectVelocityStats> {
    const { data } = await httpClient.get<ApiSuccessResponse<ProjectVelocityStats>>(`/sprints/${id}/velocity`);
    return data.data!;
  },

  // ── Daily Standups ──────────────────────────────────────────────────────────

  async listStandups(id: string, date?: string): Promise<SprintStandup[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SprintStandup[] }>>(
      `/sprints/${id}/standups`,
      { params: { date } },
    );
    return data.data!.items;
  },

  async saveStandup(
    id: string,
    payload: { yesterday: string; today: string; blockers?: string; date: string },
  ): Promise<SprintStandup> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ standup: SprintStandup }>>(
      `/sprints/${id}/standups`,
      payload,
    );
    return data.data!.standup;
  },

  // ── Retrospectives ──────────────────────────────────────────────────────────

  async listRetroItems(id: string): Promise<SprintRetrospective[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SprintRetrospective[] }>>(
      `/sprints/${id}/retro`,
    );
    return data.data!.items;
  },

  async createRetroItem(
    id: string,
    payload: { projectId: string; category: string; content: string; isAnonymous?: boolean },
  ): Promise<SprintRetrospective> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ retroItem: SprintRetrospective }>>(
      `/sprints/${id}/retro`,
      payload,
    );
    return data.data!.retroItem;
  },

  async toggleVoteRetroItem(itemId: string): Promise<SprintRetrospective> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ retroItem: SprintRetrospective }>>(
      `/sprints/retro/${itemId}/vote`,
    );
    return data.data!.retroItem;
  },

  async addRetroComment(itemId: string, content: string): Promise<SprintRetrospective> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ retroItem: SprintRetrospective }>>(
      `/sprints/retro/${itemId}/comments`,
      { content },
    );
    return data.data!.retroItem;
  },

  async deleteRetroItem(itemId: string): Promise<void> {
    await httpClient.delete(`/sprints/retro/${itemId}`);
  },

  // ── Releases & Versions ─────────────────────────────────────────────────────

  async listVersions(projectId: string): Promise<Version[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Version[] }>>('/releases/versions', {
      params: { projectId },
    });
    return data.data!.items;
  },

  async createVersion(payload: Partial<Version>): Promise<Version> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ version: Version }>>(
      '/releases/versions',
      payload,
    );
    return data.data!.version;
  },

  async listReleases(projectId: string): Promise<Release[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Release[] }>>('/releases', {
      params: { projectId },
    });
    return data.data!.items;
  },

  async createRelease(payload: Partial<Release>): Promise<Release> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ release: Release }>>('/releases', payload);
    return data.data!.release;
  },

  async updateRelease(id: string, payload: Partial<Release>): Promise<Release> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ release: Release }>>(
      `/releases/${id}`,
      payload,
    );
    return data.data!.release;
  },

  async deleteRelease(id: string): Promise<void> {
    await httpClient.delete(`/releases/${id}`);
  },

  async publishRelease(id: string, notesContent?: string): Promise<Release> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ release: Release }>>(
      `/releases/${id}/publish`,
      { notesContent },
    );
    return data.data!.release;
  },

  async getReleaseNotes(id: string): Promise<ReleaseNote | null> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ notes: ReleaseNote | null }>>(
      `/releases/${id}/notes`,
    );
    return data.data!.notes;
  },
};
