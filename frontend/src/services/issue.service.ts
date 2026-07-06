import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  Issue,
  IssueComment,
  IssueAttachment,
  IssueWatcher,
  IssueRelation,
  IssueChecklist,
  IssueTimeLog,
  IssueActivity,
  IssueHistory,
  CursorPage,
  EpicProgress,
} from '@/types/issue.types';

export interface ListIssuesParams {
  workspaceId: string;
  projectId?: string;
  assigneeId?: string;
  reporterId?: string;
  epicId?: string;
  parentId?: string;
  sprintId?: string;
  priorityId?: string;
  statusId?: string;
  labelIds?: string;
  cursor?: string;
  limit?: number;
  sort?: 'created' | 'updated' | 'priority' | 'status' | 'due_date' | 'story_points';
  search?: string;
  filterType?:
    | 'all'
    | 'my'
    | 'assigned_to_me'
    | 'reported_by_me'
    | 'open'
    | 'closed'
    | 'overdue'
    | 'completed'
    | 'blocked'
    | 'high_priority'
    | 'recently_updated';
  isArchived?: boolean;
}

export const issueApi = {
  async list(params: ListIssuesParams): Promise<CursorPage<Issue>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Issue>>>('/issues', {
      params,
    });
    return data.data!;
  },

  async create(values: Partial<Issue>): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>('/issues', values);
    return data.data!.issue;
  },

  async get(id: string): Promise<{ issue: Issue; epicProgress?: EpicProgress }> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ issue: Issue; epicProgress?: EpicProgress }>>(
      `/issues/${id}`,
    );
    return data.data!;
  },

  async update(id: string, values: Partial<Issue> & { isArchived?: boolean }): Promise<Issue> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}`, values);
    return data.data!.issue;
  },

  async delete(id: string): Promise<void> {
    await httpClient.delete(`/issues/${id}`);
  },

  async archive(id: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}/archive`);
    return data.data!.issue;
  },

  async restore(id: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}/restore`);
    return data.data!.issue;
  },

  async duplicate(id: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}/duplicate`);
    return data.data!.issue;
  },

  async clone(id: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}/clone`);
    return data.data!.issue;
  },

  async move(id: string, targetProjectId: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}/move`, {
      targetProjectId,
    });
    return data.data!.issue;
  },

  async merge(id: string, sourceIssueId: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}/merge`, {
      sourceIssueId,
    });
    return data.data!.issue;
  },

  // ── Comments ─────────────────────────────────────────────────────────────

  async listComments(issueId: string): Promise<IssueComment[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueComment[] }>>(`/issues/${issueId}/comments`);
    return data.data!.items;
  },

  async createComment(issueId: string, content: string, parentId?: string | null): Promise<IssueComment> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ comment: IssueComment }>>(
      `/issues/${issueId}/comments`,
      { content, parentId },
    );
    return data.data!.comment;
  },

  async updateComment(commentId: string, content: string): Promise<IssueComment> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ comment: IssueComment }>>(
      `/issues/comments/${commentId}`,
      { content },
    );
    return data.data!.comment;
  },

  async deleteComment(commentId: string): Promise<void> {
    await httpClient.delete(`/issues/comments/${commentId}`);
  },

  // ── Watchers ─────────────────────────────────────────────────────────────

  async listWatchers(issueId: string): Promise<IssueWatcher[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueWatcher[] }>>(`/issues/${issueId}/watchers`);
    return data.data!.items;
  },

  async addWatcher(issueId: string, userId?: string): Promise<void> {
    await httpClient.post(`/issues/${issueId}/watchers`, { userId });
  },

  async removeWatcher(issueId: string, userId: string): Promise<void> {
    await httpClient.delete(`/issues/${issueId}/watchers/${userId}`);
  },

  // ── Attachments ──────────────────────────────────────────────────────────

  async listAttachments(issueId: string): Promise<IssueAttachment[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueAttachment[] }>>(
      `/issues/${issueId}/attachments`,
    );
    return data.data!.items;
  },

  async uploadAttachment(issueId: string, file: File, commentId?: string | null): Promise<IssueAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    if (commentId) {
      formData.append('commentId', commentId);
    }
    const { data } = await httpClient.post<ApiSuccessResponse<{ attachment: IssueAttachment }>>(
      `/issues/${issueId}/attachments`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.attachment;
  },

  async deleteAttachment(attachmentId: string): Promise<void> {
    await httpClient.delete(`/issues/attachments/${attachmentId}`);
  },

  // ── Checklists ───────────────────────────────────────────────────────────

  async listChecklist(issueId: string): Promise<IssueChecklist[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueChecklist[] }>>(`/issues/${issueId}/checklists`);
    return data.data!.items;
  },

  async createChecklistItem(issueId: string, title: string, order?: number, parentId?: string | null): Promise<IssueChecklist> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ checklistItem: IssueChecklist }>>(
      `/issues/${issueId}/checklists`,
      { title, order, parentId },
    );
    return data.data!.checklistItem;
  },

  async updateChecklistItem(
    itemId: string,
    updates: { title?: string; isCompleted?: boolean; order?: number },
  ): Promise<IssueChecklist> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ checklistItem: IssueChecklist }>>(
      `/issues/checklists/${itemId}`,
      updates,
    );
    return data.data!.checklistItem;
  },

  async deleteChecklistItem(itemId: string): Promise<void> {
    await httpClient.delete(`/issues/checklists/${itemId}`);
  },

  // ── Time Tracking ────────────────────────────────────────────────────────

  async listTimeLogs(issueId: string): Promise<IssueTimeLog[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueTimeLog[] }>>(`/issues/${issueId}/time-log`);
    return data.data!.items;
  },

  async logTime(
    issueId: string,
    payload: {
      action: 'start' | 'stop' | 'pause' | 'log';
      timeSpentSeconds?: number;
      description?: string;
      loggedAt?: string;
    },
  ): Promise<{ timeLog?: IssueTimeLog } | undefined> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ timeLog?: IssueTimeLog }>>(
      `/issues/${issueId}/time-log`,
      payload,
    );
    return data.data;
  },

  // ── Activities & History ──────────────────────────────────────────────────

  async listActivity(issueId: string): Promise<IssueActivity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueActivity[] }>>(`/issues/${issueId}/activity`);
    return data.data!.items;
  },

  async listHistory(issueId: string): Promise<IssueHistory[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueHistory[] }>>(`/issues/${issueId}/history`);
    return data.data!.items;
  },

  // ── Relationships ────────────────────────────────────────────────────────

  async listRelations(issueId: string): Promise<any[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: any[] }>>(
      `/issues/${issueId}/relations`,
    );
    return data.data!.items;
  },

  async createRelation(issueId: string, relatedIssueId: string, type: string): Promise<IssueRelation> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ relation: IssueRelation }>>(
      `/issues/${issueId}/relations`,
      { relatedIssueId, type },
    );
    return data.data!.relation;
  },

  async deleteRelation(issueId: string, relatedIssueId: string, type: string): Promise<void> {
    await httpClient.delete(`/issues/${issueId}/relations/${relatedIssueId}/${type}`);
  },
};
