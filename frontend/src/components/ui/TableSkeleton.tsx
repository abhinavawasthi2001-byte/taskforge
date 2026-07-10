'use client';

import { Flex, Skeleton } from 'antd';

interface TableSkeletonProps {
  /** Pixel width of each column's placeholder bar, left to right. */
  columnWidths: number[];
  rows?: number;
  rowHeight?: number;
  /** Wraps rows in a bordered box with row dividers, matching `DataTable`. Set false for borderless list/compact rows. */
  bordered?: boolean;
}

/** Row-shaped placeholder for `DataTable`/table-like lists — one bar per column instead of a generic block. */
export function TableSkeleton({
  columnWidths,
  rows = 6,
  rowHeight = 54,
  bordered = true,
}: TableSkeletonProps) {
  return (
    <div
      style={
        bordered
          ? {
              border: '1px solid var(--tf-color-border)',
              borderRadius: 'var(--tf-radius-control)',
              overflow: 'hidden',
            }
          : undefined
      }
    >
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <Flex
          key={rowIndex}
          align="center"
          gap={20}
          style={{
            height: rowHeight,
            padding: bordered ? '0 16px' : '0 4px',
            borderBottom:
              bordered && rowIndex !== rows - 1 ? '1px solid var(--tf-color-border)' : undefined,
          }}
        >
          {columnWidths.map((width, colIndex) => (
            <Skeleton.Input key={colIndex} active size="small" style={{ width }} />
          ))}
        </Flex>
      ))}
    </div>
  );
}
