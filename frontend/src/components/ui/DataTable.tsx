'use client';

import { Table, type TableProps } from 'antd';

import { EmptyState } from '@/components/ui/EmptyState';

export type DataTableProps<TRecord extends object> = TableProps<TRecord>;

const DEFAULT_PAGINATION: TableProps<object>['pagination'] = {
  showSizeChanger: true,
  showTotal: (total) => `${total} item${total === 1 ? '' : 's'}`,
};

/**
 * Standardized wrapper around antd's Table: consistent pagination,
 * horizontal scroll on narrow viewports, and a shared empty state,
 * with every other Table feature (sorting, row selection, loading)
 * passed straight through via antd's own prop types.
 *
 * Sorting is column-driven — pass `sorter` on individual `columns`
 * entries exactly as antd's Table API expects; this wrapper adds no
 * extra sorting logic.
 */
export function DataTable<TRecord extends object>({
  pagination,
  scroll,
  locale,
  ...rest
}: DataTableProps<TRecord>) {
  return (
    <Table<TRecord>
      pagination={pagination === false ? false : { ...DEFAULT_PAGINATION, ...pagination }}
      scroll={{ x: 'max-content', ...scroll }}
      locale={{ emptyText: <EmptyState />, ...locale }}
      {...rest}
    />
  );
}
