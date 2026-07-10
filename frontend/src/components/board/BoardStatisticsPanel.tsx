'use client';

import { Col, Row, Typography } from 'antd';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/issue/UserAvatar';
import type { BoardStatistics } from '@/types/board.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface StatTileProps {
  label: string;
  value: string;
}

function StatTile({ label, value }: StatTileProps) {
  return (
    <DashboardCard>
      <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
        {label}
      </Typography.Text>
      <Typography.Title level={3} style={{ margin: '4px 0 0' }}>
        {value}
      </Typography.Title>
    </DashboardCard>
  );
}

function formatHours(hours: number | null): string {
  if (hours === null) return '—';
  if (hours < 24) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

/** Board Dashboard's statistics grid + recent activity — the spec's "BOARD DASHBOARD" section. */
export function BoardStatisticsPanel({ stats }: { stats: BoardStatistics }) {
  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col xs={12} md={8} lg={4}>
          <StatTile label="Active Issues" value={String(stats.activeIssues)} />
        </Col>
        <Col xs={12} md={8} lg={4}>
          <StatTile label="Completed" value={String(stats.completed)} />
        </Col>
        <Col xs={12} md={8} lg={4}>
          <StatTile label="Blocked" value={String(stats.blocked)} />
        </Col>
        <Col xs={12} md={8} lg={4}>
          <StatTile label="Cycle Time" value={formatHours(stats.cycleTimeHours)} />
        </Col>
        <Col xs={12} md={8} lg={4}>
          <StatTile label="Lead Time" value={formatHours(stats.leadTimeHours)} />
        </Col>
        <Col xs={12} md={8} lg={4}>
          <StatTile label="Avg. Completion / day" value={stats.averageCompletionPerDay.toFixed(1)} />
        </Col>
      </Row>

      <div style={{ marginTop: 20 }}>
        <DashboardCard title="Recent Activity">
          {stats.recentActivity.length === 0 ? (
            <EmptyState description="No recent activity" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {stats.recentActivity.map((activity) => (
                <div key={activity.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UserAvatar user={activity.actor} size={28} showTooltip={false} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Typography.Text style={{ fontSize: 13 }}>
                      {activity.actor ? `${activity.actor.firstName} ${activity.actor.lastName}` : 'Someone'}{' '}
                      <Typography.Text type="secondary">{describeAction(activity.action)}</Typography.Text>
                    </Typography.Text>
                  </div>
                  <Typography.Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                    {formatRelativeTime(activity.createdAt)}
                  </Typography.Text>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </div>
    </div>
  );
}

function describeAction(action: string): string {
  switch (action) {
    case 'board.created':
      return 'created this board';
    case 'board.updated':
      return 'updated the board';
    case 'board.archived':
      return 'archived the board';
    case 'board.restored':
      return 'restored the board';
    case 'board.duplicated':
      return 'duplicated this board';
    case 'column.created':
      return 'added a column';
    case 'column.updated':
      return 'updated a column';
    case 'column.deleted':
      return 'deleted a column';
    case 'columns.reordered':
      return 'reordered the columns';
    case 'issue.moved':
      return 'moved an issue';
    case 'wip_limit.changed':
      return 'changed a WIP limit';
    default:
      return action;
  }
}
