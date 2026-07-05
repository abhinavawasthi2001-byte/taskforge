import { message as staticMessage } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';

import { getAntdApiRefs } from '@/providers/antdApiBridge';

function resolveMessageApi(): MessageInstance {
  return getAntdApiRefs()?.message ?? staticMessage;
}

/**
 * Centralized transient toast helper. Prefers the theme-aware instance
 * supplied by `AntdAppProvider`; falls back to antd's static `message`
 * API if called before the provider has mounted.
 */
export const messageHelper = {
  success: (content: string) => resolveMessageApi().success(content),
  error: (content: string) => resolveMessageApi().error(content),
  warning: (content: string) => resolveMessageApi().warning(content),
  info: (content: string) => resolveMessageApi().info(content),
};
