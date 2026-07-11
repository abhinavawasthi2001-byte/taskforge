'use client';

import { Flex, Typography } from 'antd';

import { Progress } from '@/components/ui/Progress';
import { Tag } from '@/components/ui/Tag';

interface CapacityMeterProps {
  storyPointCapacity: number | null;
  committedPoints: number;
  isOverloaded: boolean;
}

/** The Sprint Planning page's "overload" warning — Jira-style, warns rather than blocks committing over capacity. */
export function CapacityMeter({ storyPointCapacity, committedPoints, isOverloaded }: CapacityMeterProps) {
  const percent =
    storyPointCapacity && storyPointCapacity > 0
      ? Math.min(100, Math.round((committedPoints / storyPointCapacity) * 100))
      : 0;

  return (
    <Flex vertical gap={6}>
      <Flex align="center" justify="space-between">
        <Typography.Text style={{ fontSize: 12.5 }} type="secondary">
          Capacity
        </Typography.Text>
        <Flex align="center" gap={6}>
          <Typography.Text style={{ fontSize: 12.5 }}>
            {committedPoints} {storyPointCapacity !== null ? `/ ${storyPointCapacity}` : ''} pts
          </Typography.Text>
          {isOverloaded && <Tag color="orange">Overloaded</Tag>}
        </Flex>
      </Flex>
      {storyPointCapacity !== null && (
        <Progress
          percent={percent}
          showInfo={false}
          size="small"
          strokeColor={isOverloaded ? 'var(--tf-color-danger)' : undefined}
        />
      )}
    </Flex>
  );
}
