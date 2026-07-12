'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { notificationHelper } from '@/components/ui/notificationHelper';
import { NotificationContext } from '@/contexts/NotificationContext';
import { useAuth } from '@/contexts/AuthContext';
import { notificationApi } from '@/services/notification.service';
import { connectSocket, getSocket } from '@/services/socket/socketClient';
import type { Notification } from '@/types/notification.types';
import { buildNotificationRoute } from '@/utils/buildNotificationRoute.util';

interface NotificationProviderProps {
  children: ReactNode;
}

function browserPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

/**
 * The app-wide live notification pipeline. Connecting the shared socket
 * here (once authenticated) — rather than leaving it to the per-page
 * realtime hooks — is what makes `notification:new` reach the Bell on
 * EVERY page: the server auto-joins each connection to its own
 * `user:${userId}` room, so no explicit room join happens client-side.
 *
 * Per event: bump the badge, invalidate the list/inbox queries, and
 * surface it once — an in-app toast when the tab is visible, a browser
 * Notification (deep-linking on click) when it's hidden. Never both:
 * the two channels are the same message for two attention states.
 */
export function NotificationProvider({ children }: NotificationProviderProps) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [unreadCount, setUnreadCount] = useState(0);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(
    'unsupported',
  );

  useEffect(() => {
    setBrowserPermission(browserPermissionState());
  }, []);

  const refreshCounts = useCallback(() => {
    notificationApi
      .counts()
      .then((counts) => setUnreadCount(counts.unread))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }

    connectSocket();
    refreshCounts();

    const socket = getSocket();

    const handleNew = (notification: Notification) => {
      setUnreadCount((count) => count + 1);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['inbox-summary'] });

      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        notificationHelper.info(notification.title, {
          description: notification.body || undefined,
        });
      } else if (browserPermissionState() === 'granted') {
        const browserNotification = new window.Notification(notification.title, {
          body: notification.body || undefined,
          tag: notification.id,
        });
        browserNotification.onclick = () => {
          window.focus();
          const route = buildNotificationRoute(notification);
          if (route) window.location.assign(route);
        };
      }
    };

    const handleUpdate = () => {
      refreshCounts();
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['inbox-summary'] });
    };

    socket.on('notification:new', handleNew);
    socket.on('notification:update', handleUpdate);
    // Counts can drift across a long disconnect (missed events beyond the
    // server's 2-minute recovery buffer) — refetch on every reconnect.
    socket.io.on('reconnect', refreshCounts);

    return () => {
      socket.off('notification:new', handleNew);
      socket.off('notification:update', handleUpdate);
      socket.io.off('reconnect', refreshCounts);
    };
  }, [isAuthenticated, queryClient, refreshCounts]);

  const requestBrowserPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const result = await window.Notification.requestPermission();
    setBrowserPermission(result);
  }, []);

  const contextValue = useMemo(
    () => ({ unreadCount, refreshCounts, browserPermission, requestBrowserPermission }),
    [unreadCount, refreshCounts, browserPermission, requestBrowserPermission],
  );

  return (
    <NotificationContext.Provider value={contextValue}>{children}</NotificationContext.Provider>
  );
}
