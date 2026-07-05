'use client';

import { Alert as AntAlert, type AlertProps } from 'antd';

export type { AlertProps };

/** Persistent inline status banner — for transient feedback use `messageHelper`/`notificationHelper` instead. */
export function Alert(props: AlertProps) {
  return <AntAlert {...props} />;
}
