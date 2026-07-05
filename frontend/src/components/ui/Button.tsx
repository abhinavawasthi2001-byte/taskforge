'use client';

import { Button as AntButton, type ButtonProps } from 'antd';

export type { ButtonProps };

/**
 * Thin wrapper around antd's Button. Feature code imports this instead of
 * `antd` directly, so a future design change (e.g. swapping the button
 * primitive) touches one file instead of every call site.
 */
export function Button(props: ButtonProps) {
  return <AntButton {...props} />;
}
