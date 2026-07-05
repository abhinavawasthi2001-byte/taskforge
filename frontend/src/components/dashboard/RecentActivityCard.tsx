'use client';

import { Flex, Typography } from 'antd';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Avatar } from '@/components/ui/Avatar';
import { messageHelper } from '@/components/ui/messageHelper';
import type { ActivityItem } from '@/types/dashboard.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

const AVATAR_COLORS = [
  'var(--tf-color-primary)',
  'var(--tf-color-purple)',
  'var(--tf-color-success)',
  'var(--tf-color-warning)',
];

interface RecentActivityCardProps {
  items: ActivityItem[];
}

export function RecentActivityCard({ items }: RecentActivityCardProps) {
  return (
    <DashboardCard
      title="Recent Activity"
      extra={
        <Typography.Link
          onClick={() => messageHelper.info('Activity history is coming in a later phase.')}
        >
          View all
        </Typography.Link>
      }
    >
      <Flex vertical gap={20}>
        {items.map((item, index) => (
          <Flex key={item.id} gap={12} align="flex-start">
            <Avatar
              size={32}
              style={{
                backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
                flexShrink: 0,
              }}
            >
              {item.actorInitials}
            </Avatar>
            <Typography.Text style={{ fontSize: 13.5, flex: 1 }}>
              <Typography.Text strong>{item.actorName}</Typography.Text> {item.action}{' '}
              <Typography.Text strong>{item.target}</Typography.Text>
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
              {formatRelativeTime(item.occurredAt)}
            </Typography.Text>
          </Flex>
        ))}
      </Flex>
    </DashboardCard>
  );
}
