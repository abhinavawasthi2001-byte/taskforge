import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type {
  ActivityAction,
  ActivityEntry,
  Announcement,
  CursorPage,
  InboxSummary,
  MentionEntry,
  Notification,
  NotificationCounts,
  NotificationPreference,
  NotificationView,
  NotificationType,
  PresenceEntry,
  WatchedIssueEntry,
} from '@/types/notification.types';

export interface ListNotificationsParams {
  cursor?: string;
  limit?: number;
  view?: NotificationView;
  type?: NotificationType;
  search?: string;
}

/** All `/api/notifications`, `/api/preferences/notifications`, `/api/inbox`, `/api/activity`, `/api/presence`, and `/api/announcements` calls. */
export const notificationApi = {
  async list(params: ListNotificationsParams): Promise<CursorPage<Notification>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Notification>>>(
      '/notifications',
      { params },
    );
    return data.data!;
  },

  async counts(): Promise<NotificationCounts> {
    const { data } =
      await httpClient.get<ApiSuccessResponse<{ counts: NotificationCounts }>>(
        '/notifications/counts',
      );
    return data.data!.counts;
  },

  async markRead(id: string): Promise<Notification> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ notification: Notification }>>(
      `/notifications/${id}/read`,
    );
    return data.data!.notification;
  },

  async markUnread(id: string): Promise<Notification> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ notification: Notification }>>(
      `/notifications/${id}/unread`,
    );
    return data.data!.notification;
  },

  async markAllRead(): Promise<number> {
    const { data } =
      await httpClient.patch<ApiSuccessResponse<{ updatedCount: number }>>(
        '/notifications/read-all',
      );
    return data.data!.updatedCount;
  },

  async setArchived(id: string, archived: boolean): Promise<Notification> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ notification: Notification }>>(
      `/notifications/${id}/${archived ? 'archive' : 'unarchive'}`,
    );
    return data.data!.notification;
  },

  async setStarred(id: string, starred: boolean): Promise<Notification> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ notification: Notification }>>(
      `/notifications/${id}/${starred ? 'star' : 'unstar'}`,
    );
    return data.data!.notification;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/notifications/${id}`);
  },

  // ── Preferences ──────────────────────────────────────────────────────

  async listPreferences(): Promise<NotificationPreference[]> {
    const { data } = await httpClient.get<
      ApiSuccessResponse<{ preferences: NotificationPreference[] }>
    >('/preferences/notifications');
    return data.data!.preferences;
  },

  async updatePreference(
    input: Partial<Omit<NotificationPreference, 'id'>> & {
      workspaceId?: string | null;
      projectId?: string | null;
    },
  ): Promise<NotificationPreference> {
    const { data } = await httpClient.patch<
      ApiSuccessResponse<{ preference: NotificationPreference }>
    >('/preferences/notifications', input);
    return data.data!.preference;
  },

  async removePreference(id: string): Promise<void> {
    await httpClient.delete(`/preferences/notifications/${id}`);
  },

  // ── Inbox ────────────────────────────────────────────────────────────

  async inboxSummary(): Promise<InboxSummary> {
    const { data } =
      await httpClient.get<ApiSuccessResponse<{ summary: InboxSummary }>>('/inbox');
    return data.data!.summary;
  },

  async inboxMentions(params: { cursor?: string; limit?: number }): Promise<CursorPage<MentionEntry>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<MentionEntry>>>(
      '/inbox/mentions',
      { params },
    );
    return data.data!;
  },

  async inboxWatching(params: { limit?: number }): Promise<CursorPage<WatchedIssueEntry>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<WatchedIssueEntry>>>(
      '/inbox/watching',
      { params },
    );
    return data.data!;
  },

  // ── Activity feed ────────────────────────────────────────────────────

  async myActivity(params: {
    cursor?: string;
    limit?: number;
    action?: ActivityAction;
  }): Promise<CursorPage<ActivityEntry>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<ActivityEntry>>>(
      '/activity',
      { params },
    );
    return data.data!;
  },

  async workspaceActivity(
    workspaceId: string,
    params: { cursor?: string; limit?: number; action?: ActivityAction; actorUserId?: string },
  ): Promise<CursorPage<ActivityEntry>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<ActivityEntry>>>(
      `/activity/workspace/${workspaceId}`,
      { params },
    );
    return data.data!;
  },

  async projectActivity(
    projectId: string,
    params: { cursor?: string; limit?: number; action?: ActivityAction },
  ): Promise<CursorPage<ActivityEntry>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<ActivityEntry>>>(
      `/activity/project/${projectId}`,
      { params },
    );
    return data.data!;
  },

  // ── Presence ─────────────────────────────────────────────────────────

  async presence(workspaceId: string): Promise<PresenceEntry[]> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ entries: PresenceEntry[] }>>(
      '/presence',
      { params: { workspaceId } },
    );
    return data.data!.entries;
  },

  // ── Announcements ────────────────────────────────────────────────────

  async listAnnouncements(
    workspaceId: string,
    params?: { cursor?: string; limit?: number; activeOnly?: boolean },
  ): Promise<CursorPage<Announcement>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Announcement>>>(
      '/announcements',
      { params: { workspaceId, ...params } },
    );
    return data.data!;
  },

  async createAnnouncement(input: {
    workspaceId: string;
    title: string;
    body?: string;
    isPinned?: boolean;
    expiresAt?: string | null;
  }): Promise<Announcement> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ announcement: Announcement }>>(
      '/announcements',
      input,
    );
    return data.data!.announcement;
  },

  async updateAnnouncement(
    id: string,
    input: {
      workspaceId: string;
      title?: string;
      body?: string;
      isPinned?: boolean;
      expiresAt?: string | null;
    },
  ): Promise<Announcement> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ announcement: Announcement }>>(
      `/announcements/${id}`,
      input,
    );
    return data.data!.announcement;
  },

  async removeAnnouncement(id: string, workspaceId: string): Promise<void> {
    await httpClient.delete(`/announcements/${id}`, { params: { workspaceId } });
  },
};
