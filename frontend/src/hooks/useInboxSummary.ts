import { useQuery } from '@tanstack/react-query';

import { notificationApi } from '@/services/notification.service';

/** The Inbox page's tab badges — invalidated by `NotificationProvider` on every live notification event. */
export function useInboxSummary() {
  return useQuery({
    queryKey: ['inbox-summary'],
    queryFn: () => notificationApi.inboxSummary(),
  });
}
