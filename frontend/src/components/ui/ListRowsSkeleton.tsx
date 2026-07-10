'use client';

import { Flex, Skeleton } from 'antd';

interface ListRowsSkeletonProps {
  rows?: number;
  avatarSize?: number;
  /** SessionCard-style rows (device + badge/location) need 2 lines; a single-line activity feed needs 1. */
  lines?: 1 | 2;
  /** SessionCard's trailing "Log out" button. */
  trailing?: boolean;
}

/** Row-shaped placeholder for avatar + text-line lists — `SessionCard`, `ActivityTimeline`, etc. */
export function ListRowsSkeleton({
  rows = 4,
  avatarSize = 32,
  lines = 2,
  trailing = false,
}: ListRowsSkeletonProps) {
  return (
    <Flex vertical gap={18}>
      {Array.from({ length: rows }).map((_, index) => (
        <Flex key={index} align="center" gap={12}>
          <Skeleton.Avatar active size={avatarSize} />
          <Flex vertical gap={6} style={{ flex: 1 }}>
            <Skeleton.Input active size="small" style={{ width: lines === 2 ? '55%' : '75%' }} />
            {lines === 2 && <Skeleton.Input active size="small" style={{ width: '35%' }} />}
          </Flex>
          {trailing && <Skeleton.Button active size="small" style={{ width: 70 }} />}
        </Flex>
      ))}
    </Flex>
  );
}
