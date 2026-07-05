'use client';

import { Empty, type EmptyProps } from 'antd';

export type EmptyStateProps = EmptyProps;

/**
 * Consistent "nothing here" placeholder for lists, tables, and search
 * results. Defaults to antd's built-in illustration; override
 * `description`/`image` per use case.
 */
export function EmptyState(props: EmptyStateProps) {
  return <Empty {...props} />;
}
