import { notification as staticNotification } from 'antd';
import type { NotificationInstance } from 'antd/es/notification/interface';

import { getAntdApiRefs } from '@/providers/antdApiBridge';

function resolveNotificationApi(): NotificationInstance {
  return getAntdApiRefs()?.notification ?? staticNotification;
}

interface NotificationOptions {
  description?: string;
}

/**
 * Centralized notification-panel helper (persistent top-right toasts with
 * a title + optional description). Prefers the theme-aware instance
 * supplied by `AntdAppProvider`; falls back to antd's static
 * `notification` API if called before the provider has mounted.
 */
export const notificationHelper = {
  success: (message: string, options?: NotificationOptions) =>
    resolveNotificationApi().success({ message, description: options?.description }),
  error: (message: string, options?: NotificationOptions) =>
    resolveNotificationApi().error({ message, description: options?.description }),
  warning: (message: string, options?: NotificationOptions) =>
    resolveNotificationApi().warning({ message, description: options?.description }),
  info: (message: string, options?: NotificationOptions) =>
    resolveNotificationApi().info({ message, description: options?.description }),
};
