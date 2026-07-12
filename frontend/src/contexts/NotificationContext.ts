import { createContext, useContext } from 'react';

export interface NotificationContextValue {
  /** Live unread count — the Bell badge. Kept current by socket events, not polling. */
  unreadCount: number;
  /** Re-fetch counts from the API (after bulk actions like mark-all-read). */
  refreshCounts: () => void;
  /** Browser Notification API permission state; 'unsupported' when the API doesn't exist (SSR/older browsers). */
  browserPermission: NotificationPermission | 'unsupported';
  /** Ask the browser for push permission — must be called from a user gesture. */
  requestBrowserPermission: () => Promise<void>;
}

export const NotificationContext = createContext<NotificationContextValue | null>(null);

/** Live notification state (unread badge, browser-push permission). Must be used within `NotificationProvider`. */
export function useNotifications(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}
