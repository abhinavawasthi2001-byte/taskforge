'use client';

import { App } from 'antd';
import { useEffect, type ReactNode } from 'react';

import { setAntdApiRefs } from '@/providers/antdApiBridge';

interface AntdAppProviderProps {
  children: ReactNode;
}

function ApiBridge() {
  const { message, notification } = App.useApp();

  useEffect(() => {
    setAntdApiRefs({ message, notification });
  }, [message, notification]);

  return null;
}

/**
 * Wraps the tree in antd's `App` component, which provides theme-aware
 * `message`/`notification`/`modal` instances (unlike the static
 * `message.success()` import, these pick up ConfigProvider's tokens) and
 * renders their required holders. `ApiBridge` captures those instances
 * into `antdApiBridge` so `messageHelper`/`notificationHelper` can call
 * them from outside the component tree.
 */
export function AntdAppProvider({ children }: AntdAppProviderProps) {
  return (
    <App>
      <ApiBridge />
      {children}
    </App>
  );
}
