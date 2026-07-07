import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  Notification,
  NotificationPreference,
  Activity,
  Announcement,
  Inbox,
} from '@/types/notification.types';

export const notificationApi = {
  // ── Notifications ──────────────────────────────────────────────────────────

  async list(workspaceId: string, isRead?: boolean): Promise<Notification[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Notification[] }>>('/notifications', {
      params: { workspaceId, isRead },
    });
    return data.data!.items;
  },

  async markRead(id: string): Promise<Notification> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ notification: Notification }>>(
      `/notifications/${id}/read`,
    );
    return data.data!.notification;
  },

  async markAllRead(workspaceId: string): Promise<void> {
    await httpClient.patch('/notifications/read-all', { workspaceId });
  },

  async delete(id: string): Promise<void> {
    await httpClient.delete(`/notifications/${id}`);
  },

  // ── Preferences settings ───────────────────────────────────────────────────

  async getPreferences(workspaceId: string): Promise<NotificationPreference> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ preference: NotificationPreference }>>(
      '/notifications/preferences',
      { params: { workspaceId } },
    );
    return data.data!.preference;
  },

  async updatePreferences(payload: Partial<NotificationPreference> & { workspaceId: string }): Promise<NotificationPreference> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ preference: NotificationPreference }>>(
      '/notifications/preferences',
      payload,
    );
    return data.data!.preference;
  },

  // ── Timelines Activity ─────────────────────────────────────────────────────

  async listWorkspaceActivity(workspaceId: string): Promise<Activity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Activity[] }>>(
      `/notifications/activity/workspace/${workspaceId}`,
    );
    return data.data!.items;
  },

  async listProjectActivity(projectId: string): Promise<Activity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Activity[] }>>(
      `/notifications/activity/project/${projectId}`,
    );
    return data.data!.items;
  },

  async listIssueActivity(issueId: string): Promise<Activity[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Activity[] }>>(
      `/notifications/activity/issue/${issueId}`,
    );
    return data.data!.items;
  },

  // ── Announcements ──────────────────────────────────────────────────────────

  async listAnnouncements(workspaceId: string, projectId?: string | null): Promise<Announcement[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Announcement[] }>>(
      '/notifications/announcements',
      { params: { workspaceId, projectId } },
    );
    return data.data!.items;
  },

  async createAnnouncement(payload: Partial<Announcement> & { workspaceId: string }): Promise<Announcement> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ announcement: Announcement }>>(
      '/notifications/announcements',
      payload,
    );
    return data.data!.announcement;
  },

  async deleteAnnouncement(id: string): Promise<void> {
    await httpClient.delete(`/notifications/announcements/${id}`);
  },

  // ── Inbox Queues ───────────────────────────────────────────────────────────

  async listInbox(workspaceId: string): Promise<Inbox[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ items: Inbox[] }>>('/notifications/inbox', {
      params: { workspaceId },
    });
    return data.data!.items;
  },

  async toggleStar(id: string, isStarred: boolean): Promise<Inbox> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ inbox: Inbox }>>(
      `/notifications/${id}/star`,
      { isStarred },
    );
    return data.data!.inbox;
  },

  async toggleRead(id: string, isRead: boolean): Promise<Inbox> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ inbox: Inbox }>>(
      `/notifications/${id}/inbox-read`,
      { isRead },
    );
    return data.data!.inbox;
  },

  async toggleArchive(id: string, isArchived: boolean): Promise<Inbox> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ inbox: Inbox }>>(
      `/notifications/${id}/archive`,
      { isArchived },
    );
    return data.data!.inbox;
  },
};
