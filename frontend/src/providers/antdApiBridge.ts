import type { MessageInstance } from 'antd/es/message/interface';
import type { NotificationInstance } from 'antd/es/notification/interface';

/**
 * Module-level singleton holding the theme-aware `message`/`notification`
 * instances produced by antd's `App.useApp()`. `AntdAppProvider` populates
 * this on mount; `messageHelper`/`notificationHelper` read from it, which
 * is what lets those helpers be called from anywhere — including plain
 * service/utility modules — instead of only from within a component tree.
 */
interface AntdApiRefs {
  message: MessageInstance;
  notification: NotificationInstance;
}

let apiRefs: AntdApiRefs | null = null;

export function setAntdApiRefs(refs: AntdApiRefs): void {
  apiRefs = refs;
}

export function getAntdApiRefs(): AntdApiRefs | null {
  return apiRefs;
}
