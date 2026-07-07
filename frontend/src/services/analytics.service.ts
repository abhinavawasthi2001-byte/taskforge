import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  Dashboard,
  SavedReport,
  ScheduledReport,
  WorkspaceSummary,
  ProjectVelocity,
  UserWorkload,
  BurndownData,
  BurnupData,
} from '@/types/analytics.types';

export const analyticsApi = {
  // ── Metrics Engines ────────────────────────────────────────────────────────

  async getWorkspaceSummary(workspaceId: string): Promise<WorkspaceSummary> {
    const { data } = await httpClient.get<ApiSuccessResponse<WorkspaceSummary>>('/analytics/workspace', {
      params: { workspaceId },
    });
    return data.data!;
  },

  async getWorkspaceWorkload(workspaceId: string): Promise<UserWorkload[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<UserWorkload[]>>('/analytics/workload', {
      params: { workspaceId },
    });
    return data.data!;
  },

  async getSprintBurndown(sprintId: string, workspaceId: string): Promise<BurndownData> {
    const { data } = await httpClient.get<ApiSuccessResponse<BurndownData>>(
      `/analytics/sprint/${sprintId}/burndown`,
      { params: { workspaceId } },
    );
    return data.data!;
  },

  async getSprintBurnup(sprintId: string, workspaceId: string): Promise<BurnupData> {
    const { data } = await httpClient.get<ApiSuccessResponse<BurnupData>>(
      `/analytics/sprint/${sprintId}/burnup`,
      { params: { workspaceId } },
    );
    return data.data!;
  },

  async getProjectVelocity(projectId: string, workspaceId: string): Promise<ProjectVelocity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<ProjectVelocity[]>>(
      `/analytics/project/${projectId}/velocity`,
      { params: { workspaceId } },
    );
    return data.data!;
  },

  // ── Dashboards Builder ─────────────────────────────────────────────────────

  async listDashboards(workspaceId: string, projectId?: string | null): Promise<Dashboard[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Dashboard[] }>>(
      '/analytics/dashboards',
      { params: { workspaceId, projectId } },
    );
    return data.data!.items;
  },

  async createDashboard(payload: Partial<Dashboard> & { workspaceId: string }): Promise<Dashboard> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ dashboard: Dashboard }>>(
      '/analytics/dashboards',
      payload,
    );
    return data.data!.dashboard;
  },

  async getDashboard(id: string): Promise<Dashboard> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ dashboard: Dashboard }>>(
      `/analytics/dashboards/${id}`,
    );
    return data.data!.dashboard;
  },

  async updateDashboard(id: string, payload: Partial<Dashboard>): Promise<Dashboard> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ dashboard: Dashboard }>>(
      `/analytics/dashboards/${id}`,
      payload,
    );
    return data.data!.dashboard;
  },

  async deleteDashboard(id: string): Promise<void> {
    await httpClient.delete(`/analytics/dashboards/${id}`);
  },

  async duplicateDashboard(id: string): Promise<Dashboard> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ dashboard: Dashboard }>>(
      `/analytics/dashboards/${id}/duplicate`,
    );
    return data.data!.dashboard;
  },

  // ── Saved Reports & Schedules ──────────────────────────────────────────────

  async listReports(workspaceId: string, projectId?: string | null): Promise<SavedReport[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: SavedReport[] }>>('/analytics/reports', {
      params: { workspaceId, projectId },
    });
    return data.data!.items;
  },

  async createReport(payload: Partial<SavedReport> & { workspaceId: string }): Promise<SavedReport> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ report: SavedReport }>>(
      '/analytics/reports',
      payload,
    );
    return data.data!.report;
  },

  async deleteReport(id: string): Promise<void> {
    await httpClient.delete(`/analytics/reports/${id}`);
  },

  async scheduleReport(payload: {
    workspaceId: string;
    reportId: string;
    schedule: 'daily' | 'weekly' | 'monthly';
    recipients: string[];
  }): Promise<ScheduledReport> {
    const { data } = await httpClient.post<ApiSuccessResponse<ScheduledReport>>(
      '/analytics/reports/schedule',
      payload,
    );
    return data.data!;
  },
};
