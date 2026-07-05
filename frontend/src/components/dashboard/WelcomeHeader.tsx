'use client';

import { Flex, Typography } from 'antd';
import { Calendar, ChevronDown } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/Button';
import { formatWeekRange } from '@/utils/formatWeekRange.util';
import { getTimeOfDayGreeting } from '@/utils/getTimeOfDayGreeting.util';

interface WelcomeHeaderProps {
  name: string;
}

export function WelcomeHeader({ name }: WelcomeHeaderProps) {
  const greeting = useMemo(() => getTimeOfDayGreeting(), []);
  const weekRangeLabel = useMemo(() => formatWeekRange(new Date()), []);

  return (
    <Flex align="flex-start" justify="space-between" wrap="wrap" gap={16}>
      <Flex vertical gap={4}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Good {greeting}, {name} <span aria-hidden="true">👋</span>
        </Typography.Title>
        <Typography.Text type="secondary">
          Here&apos;s what&apos;s happening with your projects today.
        </Typography.Text>
      </Flex>

      <Button icon={<Calendar size={16} />}>
        {weekRangeLabel}
        <ChevronDown size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />
      </Button>
    </Flex>
  );
}
