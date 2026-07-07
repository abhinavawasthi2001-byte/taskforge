import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  CustomField,
  CustomFieldValue,
  Workflow,
  AutomationRule,
  Webhook,
  WebhookLog,
  ApiToken,
} from '@/types/automation.types';

export const automationApi = {
  // ── Custom Fields ──────────────────────────────────────────────────────────

  async createField(payload: Partial<CustomField> & { workspaceId: string }): Promise<CustomField> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ field: CustomField }>>(
      '/automation/custom-fields',
      payload,
    );
    return data.data!.field;
  },

  async listFields(workspaceId: string, projectId?: string | null): Promise<CustomField[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: CustomField[] }>>(
      '/automation/custom-fields',
      { params: { workspaceId, projectId } },
    );
    return data.data!.items;
  },

  async deleteField(id: string): Promise<void> {
    await httpClient.delete(`/automation/custom-fields/${id}`);
  },

  async setFieldValue(issueId: string, fieldId: string, value: any): Promise<void> {
    await httpClient.post(`/automation/issues/${issueId}/fields`, { fieldId, value });
  },

  async getFieldValues(issueId: string): Promise<CustomFieldValue[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: CustomFieldValue[] }>>(
      `/automation/issues/${issueId}/fields`,
    );
    return data.data!.items;
  },

  // ── Workflows ──────────────────────────────────────────────────────────────

  async createWorkflow(payload: Partial<Workflow> & { workspaceId: string }): Promise<Workflow> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ workflow: Workflow }>>(
      '/automation/workflows',
      payload,
    );
    return data.data!.workflow;
  },

  async listWorkflows(workspaceId: string, projectId?: string | null): Promise<Workflow[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Workflow[] }>>(
      '/automation/workflows',
      { params: { workspaceId, projectId } },
    );
    return data.data!.items;
  },

  async updateWorkflow(id: string, payload: Partial<Workflow>): Promise<Workflow> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ workflow: Workflow }>>(
      `/automation/workflows/${id}`,
      payload,
    );
    return data.data!.workflow;
  },

  async deleteWorkflow(id: string): Promise<void> {
    await httpClient.delete(`/automation/workflows/${id}`);
  },

  // ── Automation Rules ───────────────────────────────────────────────────────

  async createRule(payload: Partial<AutomationRule> & { workspaceId: string }): Promise<AutomationRule> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ rule: AutomationRule }>>(
      '/automation/automation/rules',
      payload,
    );
    return data.data!.rule;
  },

  async listRules(workspaceId: string, projectId?: string | null): Promise<AutomationRule[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: AutomationRule[] }>>(
      '/automation/automation/rules',
      { params: { workspaceId, projectId } },
    );
    return data.data!.items;
  },

  async updateRule(id: string, payload: Partial<AutomationRule>): Promise<AutomationRule> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ rule: AutomationRule }>>(
      `/automation/automation/rules/${id}`,
      payload,
    );
    return data.data!.rule;
  },

  async deleteRule(id: string): Promise<void> {
    await httpClient.delete(`/automation/automation/rules/${id}`);
  },

  // ── Webhooks ───────────────────────────────────────────────────────────────

  async createWebhook(payload: Partial<Webhook> & { workspaceId: string }): Promise<Webhook> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ webhook: Webhook }>>(
      '/automation/webhooks',
      payload,
    );
    return data.data!.webhook;
  },

  async listWebhooks(workspaceId: string): Promise<Webhook[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Webhook[] }>>(
      '/automation/webhooks',
      { params: { workspaceId } },
    );
    return data.data!.items;
  },

  async deleteWebhook(id: string): Promise<void> {
    await httpClient.delete(`/automation/webhooks/${id}`);
  },

  async getWebhookLogs(id: string): Promise<WebhookLog[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: WebhookLog[] }>>(
      `/automation/webhooks/${id}/logs`,
    );
    return data.data!.items;
  },

  // ── API Tokens (PATs) ──────────────────────────────────────────────────────

  async generateToken(payload: {
    name: string;
    scopes: ('read' | 'write' | 'admin')[];
    ttlDays?: number;
  }): Promise<{ token: string; record: ApiToken }> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ token: string; record: ApiToken }>>(
      '/automation/tokens',
      payload,
    );
    return data.data!;
  },

  async listTokens(): Promise<ApiToken[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: ApiToken[] }>>(
      '/automation/tokens',
    );
    return data.data!.items;
  },

  async revokeToken(id: string): Promise<void> {
    await httpClient.delete(`/automation/tokens/${id}`);
  },
};
