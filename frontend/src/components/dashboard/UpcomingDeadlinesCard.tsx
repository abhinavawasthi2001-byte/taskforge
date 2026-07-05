'use client';

import { Flex, Typography } from 'antd';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { messageHelper } from '@/components/ui/messageHelper';
import type { DeadlineItem } from '@/types/dashboard.types';
import { getAccentColorTokens } from '@/utils/accentColor.util';

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' });

interface UpcomingDeadlinesCardProps {
  deadlines: DeadlineItem[];
}

export function UpcomingDeadlinesCard({ deadlines }: UpcomingDeadlinesCardProps) {
  return (
    <DashboardCard
      title="Upcoming Deadlines"
      extra={
        <Typography.Link
          onClick={() => messageHelper.info('The Calendar page is coming in a later phase.')}
        >
          View calendar
        </Typography.Link>
      }
    >
      <Flex vertical gap={16}>
        {deadlines.map((deadline) => {
          const { color } = getAccentColorTokens(deadline.accent);

          return (
            <Flex key={deadline.id} align="center" justify="space-between" gap={12}>
              <Flex align="center" gap={10}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: color,
                    flexShrink: 0,
                  }}
                />
                <Typography.Text style={{ fontSize: 13.5 }}>{deadline.title}</Typography.Text>
              </Flex>
              <Typography.Text strong style={{ fontSize: 13, color }}>
                {DATE_FORMAT.format(new Date(deadline.dueDate))}
              </Typography.Text>
            </Flex>
          );
        })}
      </Flex>
    </DashboardCard>
  );
}
