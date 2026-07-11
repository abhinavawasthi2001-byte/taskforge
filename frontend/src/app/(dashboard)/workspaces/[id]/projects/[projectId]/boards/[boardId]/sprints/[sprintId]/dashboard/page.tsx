'use client';

import { Col, Row, Typography } from 'antd';
import { useParams } from 'next/navigation';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Loader } from '@/components/ui/Loader';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { BurndownChart, BurnupChart, SprintHeader, VelocityChart } from '@/components/sprint';
import { useProject } from '@/hooks/useProject';
import { useSprintBurndown } from '@/hooks/useSprintBurndown';
import { useSprintBurnup } from '@/hooks/useSprintBurnup';
import { useSprintDashboard } from '@/hooks/useSprintDashboard';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

function StatTile({ label, value }: { label: string; value: string }) {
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

function describeAction(action: string): string {
  switch (action) {
    case 'sprint.created':
      return 'created this sprint';
    case 'sprint.updated':
      return 'updated the sprint';
    case 'sprint.started':
      return 'started the sprint';
    case 'sprint.completed':
      return 'completed the sprint';
    case 'sprint.reopened':
      return 'reopened the sprint';
    case 'sprint.cancelled':
      return 'cancelled the sprint';
    case 'sprint.archived':
      return 'archived the sprint';
    case 'sprint.restored':
      return 'restored the sprint';
    case 'sprint.duplicated':
      return 'duplicated this sprint';
    case 'issue.added':
      return 'added an issue';
    case 'issue.removed':
      return 'removed an issue';
    case 'goal.added':
      return 'added a goal';
    case 'goal.updated':
      return 'updated a goal';
    case 'goal.removed':
      return 'removed a goal';
    default:
      return action;
  }
}

/** Sprint Dashboard — progress, burndown/burnup, blocked issues, upcoming deadlines, recent activity. */
export default function SprintDashboardPage() {
  const { id: workspaceId, projectId, boardId, sprintId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
    sprintId: string;
  }>();
  const { data: project } = useProject(projectId);
  const { data: dashboard, isLoading } = useSprintDashboard(sprintId);
  const { data: burndown } = useSprintBurndown(sprintId);
  const { data: burnup } = useSprintBurnup(sprintId);

  const canManage = project?.myPermissions.includes('sprint:manage') ?? false;

  if (isLoading || !dashboard) {
    return <Loader />;
  }

  const { sprint, progress, blockedIssues, velocity, recentActivity, upcomingDeadlines } = dashboard;

  return (
    <div>
      <SprintHeader
        sprint={sprint}
        workspaceId={workspaceId}
        projectId={projectId}
        boardId={boardId}
        active="dashboard"
        canManage={canManage}
      />

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6} lg={4}>
          <StatTile label="Total Issues" value={String(progress.totalIssues)} />
        </Col>
        <Col xs={12} md={6} lg={4}>
          <StatTile label="Completed" value={String(progress.completedIssues)} />
        </Col>
        <Col xs={12} md={6} lg={4}>
          <StatTile label="Remaining" value={String(progress.remainingIssues)} />
        </Col>
        <Col xs={12} md={6} lg={4}>
          <StatTile label="Points Done" value={`${progress.completedPoints}/${progress.totalPoints}`} />
        </Col>
        <Col xs={12} md={6} lg={4}>
          <StatTile label="Blocked" value={String(blockedIssues.length)} />
        </Col>
        <Col xs={12} md={6} lg={4}>
          <StatTile label="% Complete" value={`${progress.percentComplete}%`} />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 4 }}>
        <Col xs={24} lg={12}>
          {burndown && <BurndownChart burndown={burndown} />}
        </Col>
        <Col xs={24} lg={12}>
          {burnup && <BurnupChart burnup={burnup} />}
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 4 }}>
        <Col xs={24} lg={12}>
          <VelocityChart velocity={velocity} />
        </Col>
        <Col xs={24} lg={12}>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <DashboardCard title="Blocked Issues">
                {blockedIssues.length === 0 ? (
                  <EmptyState description="No blocked issues" />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {blockedIssues.map((card) => (
                      <Typography.Text key={card.id} style={{ fontSize: 13 }}>
                        <Typography.Text type="secondary">{card.key}</Typography.Text> {card.title}
                      </Typography.Text>
                    ))}
                  </div>
                )}
              </DashboardCard>
            </Col>
            <Col span={24}>
              <DashboardCard title="Upcoming Deadlines">
                {upcomingDeadlines.length === 0 ? (
                  <EmptyState description="Nothing due soon" />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {upcomingDeadlines.map((card) => (
                      <Typography.Text key={card.id} style={{ fontSize: 13 }}>
                        <Typography.Text type="secondary">{card.key}</Typography.Text> {card.title}
                      </Typography.Text>
                    ))}
                  </div>
                )}
              </DashboardCard>
            </Col>
          </Row>
        </Col>
      </Row>

      <div style={{ marginTop: 16 }}>
        <DashboardCard title="Recent Activity">
          {recentActivity.length === 0 ? (
            <EmptyState description="No recent activity" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {recentActivity.map((activity) => (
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
