'use client';

import { Flex, Skeleton } from 'antd';

interface ChipsSkeletonProps {
  count?: number;
}

const WIDTHS = [70, 90, 60, 100, 80, 65, 95, 75];

/** Pill-shaped placeholders for wrapped tag/chip clusters — project label/status/priority lists. */
export function ChipsSkeleton({ count = 8 }: ChipsSkeletonProps) {
  return (
    <Flex gap={8} wrap="wrap">
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton.Button
          key={index}
          active
          size="small"
          style={{ width: WIDTHS[index % WIDTHS.length], height: 28 }}
        />
      ))}
    </Flex>
  );
}
