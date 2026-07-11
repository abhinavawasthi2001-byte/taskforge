'use client';

import { Table, type TableProps } from 'antd';
import { Columns3 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Segmented } from '@/components/ui/Segmented';
import { Checkbox } from '@/components/ui/Checkbox';

export type DataTableDensity = 'small' | 'middle' | 'large';

export interface DataTableProps<TRecord extends object> extends TableProps<TRecord> {
  /**
   * Namespaces this table's column-visibility/density persistence in
   * `localStorage` and turns on the toolbar that exposes both. Omit to
   * render the table exactly as before, with no toolbar — most tables in
   * the app are small/fixed-column and don't need either control.
   */
  storageKey?: string;
}

const DEFAULT_PAGINATION: TableProps<object>['pagination'] = {
  showSizeChanger: true,
  showTotal: (total) => `${total} item${total === 1 ? '' : 's'}`,
};

function columnKey<TRecord extends object>(
  column: NonNullable<TableProps<TRecord>['columns']>[number],
): string | null {
  const key = 'key' in column ? column.key : undefined;
  const dataIndex = 'dataIndex' in column ? column.dataIndex : undefined;
  const resolved = key ?? dataIndex;
  return typeof resolved === 'string' ? resolved : null;
}

function readStorage(key: string): string[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

/**
 * Standardized wrapper around antd's Table: consistent pagination,
 * horizontal scroll on narrow viewports, a shared empty state, and a
 * sticky header by default — with sorting/row-selection/loading passed
 * straight through via antd's own prop types (this wrapper adds no extra
 * sorting logic).
 *
 * Passing `storageKey` additionally turns on a small toolbar for column
 * visibility (checkbox dropdown; only columns with a string `title` and a
 * resolvable `key`/`dataIndex` are toggleable) and row density, both
 * persisted to `localStorage` under that key. Resizable columns, inline
 * cell editing, row grouping, and custom keyboard navigation are
 * deliberately out of scope for this pass — antd's Table doesn't support
 * them natively, and a real implementation needs a different table engine
 * (e.g. TanStack Table), which is a separate, larger undertaking.
 */
export function DataTable<TRecord extends object>({
  pagination,
  scroll,
  locale,
  sticky = true,
  size,
  columns,
  storageKey,
  ...rest
}: DataTableProps<TRecord>) {
  const toggleableColumns = useMemo(
    () =>
      (columns ?? [])
        .map((column) => ({ column, key: columnKey<TRecord>(column) }))
        .filter(
          (entry): entry is { column: (typeof entry)['column']; key: string } =>
            entry.key !== null && typeof entry.column.title === 'string' && entry.column.title !== '',
        ),
    [columns],
  );

  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [density, setDensity] = useState<DataTableDensity>(
    size === 'small' || size === 'large' ? size : 'middle',
  );

  useEffect(() => {
    if (!storageKey) return;
    setHiddenKeys(readStorage(`tf-datatable:${storageKey}:hidden`) ?? []);
    const storedDensity = readStorage(`tf-datatable:${storageKey}:density`)?.[0] as
      | DataTableDensity
      | undefined;
    if (storedDensity) setDensity(storedDensity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const persistHidden = (next: string[]) => {
    setHiddenKeys(next);
    if (storageKey && typeof window !== 'undefined') {
      window.localStorage.setItem(`tf-datatable:${storageKey}:hidden`, JSON.stringify(next));
    }
  };

  const persistDensity = (next: DataTableDensity) => {
    setDensity(next);
    if (storageKey && typeof window !== 'undefined') {
      window.localStorage.setItem(`tf-datatable:${storageKey}:density`, JSON.stringify([next]));
    }
  };

  const visibleColumns = useMemo(() => {
    if (!storageKey || hiddenKeys.length === 0) return columns;
    return columns?.filter((column) => {
      const key = columnKey<TRecord>(column);
      return key === null || !hiddenKeys.includes(key);
    });
  }, [columns, hiddenKeys, storageKey]);

  return (
    <div>
      {storageKey && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 8,
            marginBottom: 8,
          }}
        >
          <Segmented<DataTableDensity>
            size="small"
            value={density}
            onChange={persistDensity}
            options={[
              { label: 'Compact', value: 'small' },
              { label: 'Default', value: 'middle' },
              { label: 'Comfortable', value: 'large' },
            ]}
          />
          {toggleableColumns.length > 0 && (
            <Dropdown
              trigger={['click']}
              popupRender={() => (
                <div
                  style={{
                    background: 'var(--tf-color-bg-surface)',
                    border: '1px solid var(--tf-color-border)',
                    borderRadius: 'var(--tf-radius-card)',
                    boxShadow: 'var(--tf-shadow-md)',
                    padding: 8,
                    minWidth: 180,
                  }}
                >
                  {toggleableColumns.map(({ key, column }) => (
                    <div key={key} style={{ padding: '4px 6px' }}>
                      <Checkbox
                        checked={!hiddenKeys.includes(key)}
                        onChange={(event) =>
                          persistHidden(
                            event.target.checked
                              ? hiddenKeys.filter((hiddenKey) => hiddenKey !== key)
                              : [...hiddenKeys, key],
                          )
                        }
                      >
                        {column.title as string}
                      </Checkbox>
                    </div>
                  ))}
                </div>
              )}
            >
              <IconButton size="small" icon={<Columns3 size={15} />} aria-label="Toggle columns" />
            </Dropdown>
          )}
        </div>
      )}
      <Table<TRecord>
        columns={visibleColumns}
        sticky={sticky}
        size={storageKey ? density : size}
        pagination={pagination === false ? false : { ...DEFAULT_PAGINATION, ...pagination }}
        scroll={{ x: 'max-content', ...scroll }}
        locale={{ emptyText: <EmptyState />, ...locale }}
        {...rest}
      />
    </div>
  );
}
