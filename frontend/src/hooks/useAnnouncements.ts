import { useQuery } from '@tanstack/react-query';

import { notificationApi } from '@/services/notification.service';

/** A workspace's announcements — `activeOnly` for the banner, everything for the management page. */
export function useAnnouncements(workspaceId: string | null, activeOnly = false, limit = 50) {
  return useQuery({
    queryKey: ['announcements', workspaceId, activeOnly, limit],
    queryFn: () => notificationApi.listAnnouncements(workspaceId!, { activeOnly, limit }),
    enabled: workspaceId !== null,
  });
}
