import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  BulkActionResult,
  ChecklistItem,
  CursorPage,
  Issue,
  IssueActivity,
  IssueAttachment,
  IssueChecklist,
  IssueComment,
  IssueHistoryEntry,
  IssueListFilter,
  IssueListItem,
  IssueRelation,
  IssueRelationType,
  IssueSort,
  IssueStats,
  IssueTimeLog,
  IssueWatcher,
  RichTextDoc,
} from '@/types/issue.types';
import type {
  CreateChecklistFormValues,
  CreateCommentFormValues,
  CreateIssueFormValues,
  CreateManualTimeLogFormValues,
  UpdateIssueFormValues,
} from '@/validators/issue.schemas';

export interface ListIssuesParams {
  workspaceId: string;
  projectId?: string;
  cursor?: string;
  limit?: number;
  assigneeId?: string;
  reporterId?: string;
  statusId?: string;
  priorityId?: string;
  labelId?: string;
  epicId?: string;
  sprintId?: string;
  parentIssueId?: string;
  type?: string;
  filter?: IssueListFilter;
  sort?: IssueSort;
  search?: string;
  includeArchived?: boolean;
}

interface PageParams {
  cursor?: string;
  limit?: number;
}

/** All `/api/issues` calls live here — components/hooks never touch axios directly. */
export const issueApi = {
  async list(params: ListIssuesParams): Promise<CursorPage<IssueListItem>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<IssueListItem>>>(
      '/issues',
      { params },
    );
    return data.data!;
  },

  async getStats(projectId: string): Promise<IssueStats> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ stats: IssueStats }>>(
      '/issues/stats',
      { params: { projectId } },
    );
    return data.data!.stats;
  },

  async create(
    values: CreateIssueFormValues & { description?: RichTextDoc; descriptionText?: string },
  ): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(
      '/issues',
      values,
    );
    return data.data!.issue;
  },

  async getById(id: string): Promise<Issue> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ issue: Issue }>>(`/issues/${id}`);
    return data.data!.issue;
  },

  async update(id: string, values: UpdateIssueFormValues): Promise<Issue> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ issue: Issue }>>(
      `/issues/${id}`,
      values,
    );
    return data.data!.issue;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/issues/${id}`);
  },

  async archive(id: string): Promise<void> {
    await httpClient.post(`/issues/${id}/archive`);
  },

  async restore(id: string): Promise<void> {
    await httpClient.post(`/issues/${id}/restore`);
  },

  async duplicate(id: string, values: { title?: string; cloneToProjectId?: string }): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(
      `/issues/${id}/duplicate`,
      values,
    );
    return data.data!.issue;
  },

  async clone(id: string, values: { title?: string; cloneToProjectId?: string }): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(
      `/issues/${id}/clone`,
      values,
    );
    return data.data!.issue;
  },

  async move(id: string, projectId: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(
      `/issues/${id}/move`,
      { projectId },
    );
    return data.data!.issue;
  },

  async convertType(id: string, type: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(
      `/issues/${id}/convert`,
      { type },
    );
    return data.data!.issue;
  },

  async merge(id: string, targetIssueId: string): Promise<Issue> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ issue: Issue }>>(
      `/issues/${id}/merge`,
      { targetIssueId },
    );
    return data.data!.issue;
  },

  async listSubtasks(id: string): Promise<IssueListItem[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueListItem[] }>>(
      `/issues/${id}/subtasks`,
    );
    return data.data!.items;
  },

  async listEpicChildren(id: string): Promise<IssueListItem[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: IssueListItem[] }>>(
      `/issues/${id}/epic-children`,
    );
    return data.data!.items;
  },

  // ── Comments ─────────────────────────────────────────────────────────────

  async listComments(issueId: string, params: PageParams = {}): Promise<CursorPage<IssueComment>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<IssueComment>>>(
      `/issues/${issueId}/comments`,
      { params },
    );
    return data.data!;
  },

  async createComment(issueId: string, values: CreateCommentFormValues): Promise<IssueComment> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ comment: IssueComment }>>(
      `/issues/${issueId}/comments`,
      values,
    );
    return data.data!.comment;
  },

  async updateComment(
    commentId: string,
    values: { body?: RichTextDoc; bodyText?: string; isPinned?: boolean; isResolved?: boolean },
  ): Promise<IssueComment> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ comment: IssueComment }>>(
      `/issues/comments/${commentId}`,
      values,
    );
    return data.data!.comment;
  },

  async deleteComment(commentId: string): Promise<void> {
    await httpClient.delete(`/issues/comments/${commentId}`);
  },

  async reactToComment(commentId: string, emoji: string): Promise<IssueComment> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ comment: IssueComment }>>(
      `/issues/comments/${commentId}/react`,
      { emoji },
    );
    return data.data!.comment;
  },

  // ── Watchers / Followers ─────────────────────────────────────────────────

  async listWatchers(issueId: string): Promise<IssueWatcher[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ watchers: IssueWatcher[] }>>(
      `/issues/${issueId}/watchers`,
    );
    return data.data!.watchers;
  },

  async addWatcher(issueId: string, userId?: string): Promise<{ isWatching: boolean }> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ isWatching: boolean }>>(
      `/issues/${issueId}/watchers`,
      userId ? { userId } : {},
    );
    return data.data!;
  },

  async removeWatcher(issueId: string, userId: string): Promise<{ isWatching: boolean }> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ isWatching: boolean }>>(
      `/issues/${issueId}/watchers/${userId}`,
    );
    return data.data!;
  },

  // ── Attachments ──────────────────────────────────────────────────────────

  async listAttachments(issueId: string): Promise<IssueAttachment[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ attachments: IssueAttachment[] }>>(
      `/issues/${issueId}/attachments`,
    );
    return data.data!.attachments;
  },

  async uploadAttachment(
    issueId: string,
    file: File,
    replacesAttachmentId?: string,
  ): Promise<IssueAttachment> {
    const formData = new FormData();
    formData.append('file', file);
    if (replacesAttachmentId) {
      formData.append('replacesAttachmentId', replacesAttachmentId);
    }
    const { data } = await httpClient.post<ApiSuccessResponse<{ attachment: IssueAttachment }>>(
      `/issues/${issueId}/attachments`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.attachment;
  },

  async listAttachmentVersions(attachmentId: string): Promise<IssueAttachment[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ versions: IssueAttachment[] }>>(
      `/issues/attachments/${attachmentId}/versions`,
    );
    return data.data!.versions;
  },

  async deleteAttachment(attachmentId: string): Promise<void> {
    await httpClient.delete(`/issues/attachments/${attachmentId}`);
  },

  // ── Checklists ───────────────────────────────────────────────────────────

  async listChecklists(issueId: string): Promise<IssueChecklist[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ checklists: IssueChecklist[] }>>(
      `/issues/${issueId}/checklists`,
    );
    return data.data!.checklists;
  },

  async createChecklist(
    issueId: string,
    values: CreateChecklistFormValues,
  ): Promise<IssueChecklist> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ checklist: IssueChecklist }>>(
      `/issues/${issueId}/checklists`,
      values,
    );
    return data.data!.checklist;
  },

  async updateChecklist(
    checklistId: string,
    values: { title?: string; order?: number },
  ): Promise<IssueChecklist> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ checklist: IssueChecklist }>>(
      `/issues/checklists/${checklistId}`,
      values,
    );
    return data.data!.checklist;
  },

  async deleteChecklist(checklistId: string): Promise<void> {
    await httpClient.delete(`/issues/checklists/${checklistId}`);
  },

  async addChecklistItem(
    checklistId: string,
    values: { text: string; parentItemId?: string },
  ): Promise<IssueChecklist> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ checklist: IssueChecklist }>>(
      `/issues/checklists/${checklistId}/items`,
      values,
    );
    return data.data!.checklist;
  },

  async updateChecklistItem(
    checklistId: string,
    itemId: string,
    values: Partial<Pick<ChecklistItem, 'text' | 'isDone' | 'order'>>,
  ): Promise<IssueChecklist> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ checklist: IssueChecklist }>>(
      `/issues/checklists/${checklistId}/items/${itemId}`,
      values,
    );
    return data.data!.checklist;
  },

  async deleteChecklistItem(checklistId: string, itemId: string): Promise<IssueChecklist> {
    const { data } = await httpClient.delete<ApiSuccessResponse<{ checklist: IssueChecklist }>>(
      `/issues/checklists/${checklistId}/items/${itemId}`,
    );
    return data.data!.checklist;
  },

  // ── Time tracking ────────────────────────────────────────────────────────

  async listTimeLogs(issueId: string, params: PageParams = {}): Promise<CursorPage<IssueTimeLog>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<IssueTimeLog>>>(
      `/issues/${issueId}/time-log`,
      { params },
    );
    return data.data!;
  },

  async logManualTime(
    issueId: string,
    values: CreateManualTimeLogFormValues,
  ): Promise<IssueTimeLog> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ log: IssueTimeLog }>>(
      `/issues/${issueId}/time-log`,
      values,
    );
    return data.data!.log;
  },

  async startTimer(issueId: string): Promise<IssueTimeLog> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ log: IssueTimeLog }>>(
      `/issues/${issueId}/time-log/start`,
    );
    return data.data!.log;
  },

  async pauseTimer(issueId: string): Promise<IssueTimeLog> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ log: IssueTimeLog }>>(
      `/issues/${issueId}/time-log/pause`,
    );
    return data.data!.log;
  },

  async stopTimer(issueId: string): Promise<IssueTimeLog> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ log: IssueTimeLog }>>(
      `/issues/${issueId}/time-log/stop`,
    );
    return data.data!.log;
  },

  async getRunningTimer(issueId: string): Promise<IssueTimeLog | null> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ log: IssueTimeLog | null }>>(
      `/issues/${issueId}/time-log/running`,
    );
    return data.data!.log;
  },

  // ── Relations ────────────────────────────────────────────────────────────

  async listRelations(issueId: string): Promise<IssueRelation[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ relations: IssueRelation[] }>>(
      `/issues/${issueId}/relations`,
    );
    return data.data!.relations;
  },

  async createRelation(
    issueId: string,
    relatedIssueId: string,
    type: IssueRelationType,
  ): Promise<IssueRelation> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ relation: IssueRelation }>>(
      `/issues/${issueId}/relations`,
      { relatedIssueId, type },
    );
    return data.data!.relation;
  },

  async deleteRelation(issueId: string, relationId: string): Promise<void> {
    await httpClient.delete(`/issues/${issueId}/relations/${relationId}`);
  },

  // ── Activity / History ───────────────────────────────────────────────────

  async listActivity(issueId: string, params: PageParams = {}): Promise<CursorPage<IssueActivity>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<IssueActivity>>>(
      `/issues/${issueId}/activity`,
      { params },
    );
    return data.data!;
  },

  async listHistory(
    issueId: string,
    params: PageParams = {},
  ): Promise<CursorPage<IssueHistoryEntry>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<IssueHistoryEntry>>>(
      `/issues/${issueId}/history`,
      { params },
    );
    return data.data!;
  },

  // ── Bulk actions ─────────────────────────────────────────────────────────

  async bulkAssign(issueIds: string[], assigneeId: string | null): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/assign',
      { issueIds, assigneeId },
    );
    return data.data!;
  },

  async bulkStatus(issueIds: string[], statusId: string): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/status',
      { issueIds, statusId },
    );
    return data.data!;
  },

  async bulkPriority(issueIds: string[], priorityId: string | null): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/priority',
      { issueIds, priorityId },
    );
    return data.data!;
  },

  async bulkLabels(issueIds: string[], labelIds: string[]): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/labels',
      { issueIds, labelIds },
    );
    return data.data!;
  },

  async bulkArchive(issueIds: string[]): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/archive',
      { issueIds },
    );
    return data.data!;
  },

  async bulkDelete(issueIds: string[]): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/delete',
      { issueIds },
    );
    return data.data!;
  },

  async bulkMove(issueIds: string[], projectId: string): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/move',
      { issueIds, projectId },
    );
    return data.data!;
  },

  async bulkDuplicate(issueIds: string[]): Promise<BulkActionResult> {
    const { data } = await httpClient.post<ApiSuccessResponse<BulkActionResult>>(
      '/issues/bulk/duplicate',
      { issueIds },
    );
    return data.data!;
  },
};
