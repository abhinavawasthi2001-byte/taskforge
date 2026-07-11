import { httpClient } from '@/services/api/httpClient';
import type {
  Burndown,
  Burnup,
  RetrospectiveItemCategory,
  Sprint,
  SprintActivity,
  SprintDashboard,
  SprintGoal,
  SprintPlanningData,
  SprintRetrospective,
  SprintStandup,
  SprintStatus,
  SprintVelocity,
  StandupSuggestion,
} from '@/types/sprint.types';
import type { ApiSuccessResponse } from '@/types/api.types';

export interface ListSprintsParams {
  boardId: string;
  status?: SprintStatus;
  includeArchived?: boolean;
}

export interface CreateSprintValues {
  boardId: string;
  name: string;
  goal?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  storyPointCapacity?: number | null;
  workingDays?: number | null;
}

export interface UpdateSprintValues {
  name?: string;
  goal?: string;
  description?: string;
  startDate?: string | null;
  endDate?: string | null;
  storyPointCapacity?: number | null;
  workingDays?: number | null;
}

export interface UpsertStandupValues {
  date?: string;
  yesterday: string;
  today: string;
  blockers: string;
}

/** All `/api/sprints` calls live here — components/hooks never touch axios directly. */
export const sprintApi = {
  async list(params: ListSprintsParams): Promise<Sprint[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Sprint[] }>>('/sprints', {
      params,
    });
    return data.data!.items;
  },

  async create(values: CreateSprintValues): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      '/sprints',
      values,
    );
    return data.data!.sprint;
  },

  async getById(id: string): Promise<Sprint> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ sprint: Sprint }>>(`/sprints/${id}`);
    return data.data!.sprint;
  },

  async update(id: string, values: UpdateSprintValues): Promise<Sprint> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}`,
      values,
    );
    return data.data!.sprint;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/sprints/${id}`);
  },

  async archive(id: string): Promise<void> {
    await httpClient.post(`/sprints/${id}/archive`);
  },

  async restore(id: string): Promise<void> {
    await httpClient.post(`/sprints/${id}/restore`);
  },

  async duplicate(id: string, name?: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}/duplicate`,
      { name },
    );
    return data.data!.sprint;
  },

  async start(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}/start`,
    );
    return data.data!.sprint;
  },

  async complete(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}/complete`,
    );
    return data.data!.sprint;
  },

  async reopen(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}/reopen`,
    );
    return data.data!.sprint;
  },

  async cancel(id: string): Promise<Sprint> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ sprint: Sprint }>>(
      `/sprints/${id}/cancel`,
    );
    return data.data!.sprint;
  },

  // ── Planning ─────────────────────────────────────────────────────────────

  async getPlanningData(id: string): Promise<SprintPlanningData> {
    const { data } = await httpClient.get<ApiSuccessResponse<SprintPlanningData>>(
      `/sprints/${id}/planning`,
    );
    return data.data!;
  },

  async addIssue(id: string, issueId: string): Promise<void> {
    await httpClient.post(`/sprints/${id}/issues`, { issueId });
  },

  async removeIssue(id: string, issueId: string): Promise<void> {
    await httpClient.delete(`/sprints/${id}/issues/${issueId}`);
  },

  // ── Dashboard / analytics ──────────────────────────────────────────────

  async getDashboard(id: string): Promise<SprintDashboard> {
    const { data } = await httpClient.get<ApiSuccessResponse<SprintDashboard>>(
      `/sprints/${id}/dashboard`,
    );
    return data.data!;
  },

  async getBurndown(id: string): Promise<Burndown> {
    const { data } = await httpClient.get<ApiSuccessResponse<Burndown>>(`/sprints/${id}/burndown`);
    return data.data!;
  },

  async getBurnup(id: string): Promise<Burnup> {
    const { data } = await httpClient.get<ApiSuccessResponse<Burnup>>(`/sprints/${id}/burnup`);
    return data.data!;
  },

  async getVelocity(id: string): Promise<SprintVelocity> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ velocity: SprintVelocity }>>(
      `/sprints/${id}/velocity`,
    );
    return data.data!.velocity;
  },

  async listActivity(id: string, limit?: number): Promise<SprintActivity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SprintActivity[] }>>(
      `/sprints/${id}/activity`,
      { params: { limit } },
    );
    return data.data!.items;
  },

  // ── Goals ────────────────────────────────────────────────────────────────

  async listGoals(id: string): Promise<SprintGoal[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SprintGoal[] }>>(
      `/sprints/${id}/goals`,
    );
    return data.data!.items;
  },

  async createGoal(id: string, text: string): Promise<SprintGoal> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ goal: SprintGoal }>>(
      `/sprints/${id}/goals`,
      { text },
    );
    return data.data!.goal;
  },

  async updateGoal(
    goalId: string,
    values: Partial<{ text: string; isCompleted: boolean; order: number }>,
  ): Promise<SprintGoal> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ goal: SprintGoal }>>(
      `/sprints/goals/${goalId}`,
      values,
    );
    return data.data!.goal;
  },

  async deleteGoal(goalId: string): Promise<void> {
    await httpClient.delete(`/sprints/goals/${goalId}`);
  },

  // ── Retrospective ────────────────────────────────────────────────────────

  async getRetrospective(id: string): Promise<SprintRetrospective> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ retrospective: SprintRetrospective }>>(
      `/sprints/${id}/retrospective`,
    );
    return data.data!.retrospective;
  },

  async setRetrospectiveAnonymous(id: string, isAnonymous: boolean): Promise<SprintRetrospective> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ retrospective: SprintRetrospective }>>(
      `/sprints/${id}/retrospective`,
      { isAnonymous },
    );
    return data.data!.retrospective;
  },

  async addRetrospectiveItem(
    id: string,
    values: { category: RetrospectiveItemCategory; text: string },
  ): Promise<SprintRetrospective> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ retrospective: SprintRetrospective }>>(
      `/sprints/${id}/retrospective/items`,
      values,
    );
    return data.data!.retrospective;
  },

  async removeRetrospectiveItem(id: string, itemId: string): Promise<SprintRetrospective> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ retrospective: SprintRetrospective }>>(
      `/sprints/${id}/retrospective/items/${itemId}`,
    );
    return data.data!.retrospective;
  },

  async setRetrospectiveItemActionDone(
    id: string,
    itemId: string,
    isActionDone: boolean,
  ): Promise<SprintRetrospective> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ retrospective: SprintRetrospective }>>(
      `/sprints/${id}/retrospective/items/${itemId}/action-done`,
      { isActionDone },
    );
    return data.data!.retrospective;
  },

  async toggleRetrospectiveVote(id: string, itemId: string): Promise<SprintRetrospective> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ retrospective: SprintRetrospective }>>(
      `/sprints/${id}/retrospective/items/${itemId}/vote`,
    );
    return data.data!.retrospective;
  },

  // ── Standups ─────────────────────────────────────────────────────────────

  async listStandups(id: string, date?: string): Promise<SprintStandup[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SprintStandup[] }>>(
      `/sprints/${id}/standups`,
      { params: { date } },
    );
    return data.data!.items;
  },

  async upsertStandup(id: string, values: UpsertStandupValues): Promise<SprintStandup> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ standup: SprintStandup }>>(
      `/sprints/${id}/standups`,
      values,
    );
    return data.data!.standup;
  },

  async suggestStandup(id: string): Promise<StandupSuggestion> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ suggestion: StandupSuggestion }>>(
      `/sprints/${id}/standups/suggest`,
    );
    return data.data!.suggestion;
  },
};
