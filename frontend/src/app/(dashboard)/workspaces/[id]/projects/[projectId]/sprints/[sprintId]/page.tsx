'use client';

import React, { useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Tabs, Space, Progress, Badge, message, Row, Col, Statistic, Alert } from 'antd';
import { ArrowLeft, Calendar, Flag, Settings2, Play, CheckCircle2, XCircle } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { sprintApi } from '@/services/sprint.service';
import { projectApi } from '@/services/project.service';
import { issueApi } from '@/services/issue.service';
import KanbanBoard from '@/components/board/KanbanBoard';
import type { BoardColumnWithIssues, PopulatedIssue } from '@/types/board.types';

export default function SprintDetailPage() {
  const { id: workspaceId, projectId, sprintId } = useParams<{ id: string; projectId: string; sprintId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('board');

  // 1. Fetch Sprint Dashboard Meta
  const { data: dashboard, isLoading: isDashLoading, refetch: refetchDash } = useQuery({
    queryKey: ['sprint-dashboard', sprintId],
    queryFn: () => sprintApi.getDashboard(sprintId),
    enabled: !!sprintId,
  });

  // 2. Fetch Project Statuses to build Columns
  const { data: statuses } = useQuery({
    queryKey: ['project-statuses', projectId],
    queryFn: () => projectApi.listStatuses(projectId),
    enabled: !!projectId,
  });

  // 3. Fetch Sprint Issues
  const { data: sprintIssuesPage, isLoading: isIssuesLoading, refetch: refetchIssues } = useQuery({
    queryKey: ['sprint-issues', sprintId],
    queryFn: () =>
      issueApi.list({
        workspaceId,
        projectId,
        sprintId,
        limit: 100,
      }),
    enabled: !!sprintId,
  });

  // 4. Fetch Burndown Chart data
  const { data: burndown, isLoading: isBurndownLoading } = useQuery({
    queryKey: ['sprint-burndown', sprintId],
    queryFn: () => sprintApi.getBurndown(sprintId),
    enabled: !!sprintId && activeTab === 'analytics',
  });

  // 5. Fetch Burnup Chart data
  const { data: burnup, isLoading: isBurnupLoading } = useQuery({
    queryKey: ['sprint-burnup', sprintId],
    queryFn: () => sprintApi.getBurnup(sprintId),
    enabled: !!sprintId && activeTab === 'analytics',
  });

  // Lifecycle mutations
  const completeMutation = useMutation({
    mutationFn: (targetId?: string | null) => sprintApi.complete(sprintId, targetId),
    onSuccess: () => {
      message.success('Sprint completed successfully!');
      queryClient.invalidateQueries({ queryKey: ['sprints', projectId] });
      queryClient.invalidateQueries({ queryKey: ['sprint-dashboard', sprintId] });
    },
    onError: () => message.error('Failed to complete sprint'),
  });

  const cancelMutation = useMutation({
    mutationFn: () => sprintApi.cancel(sprintId),
    onSuccess: () => {
      message.success('Sprint cancelled');
      queryClient.invalidateQueries({ queryKey: ['sprints', projectId] });
      queryClient.invalidateQueries({ queryKey: ['sprint-dashboard', sprintId] });
    },
    onError: () => message.error('Failed to cancel sprint'),
  });

  const handleComplete = () => {
    if (confirm('Complete this sprint? All unfinished issues will be returned to the backlog.')) {
      completeMutation.mutate(null);
    }
  };

  const handleCancel = () => {
    if (confirm('Cancel this sprint? All issues will roll back to the backlog.')) {
      cancelMutation.mutate();
    }
  };

  // Build Kanban columns state for sprint issues
  const kanbanColumns = useMemo((): BoardColumnWithIssues[] => {
    if (!statuses || !sprintIssuesPage) return [];

    const issues = (sprintIssuesPage.items ?? []) as any[];

    return statuses.map((status) => {
      const statusIssues = issues
        .filter((issue) => {
          const sId = typeof issue.statusId === 'object' ? issue.statusId._id : issue.statusId;
          return sId === status.id;
        })
        .map((issue, idx) => ({
          positionId: `sprint-pos-${issue.id}`,
          order: (idx + 1) * 1000,
          issue: issue as any,
        }));

      return {
        id: `status-${status.id}`,
        boardId: sprintId,
        projectId,
        statusId: status.id,
        name: status.name,
        color: status.color,
        icon: null,
        order: status.order,
        wipLimit: null,
        isDoneColumn: status.category === 'done',
        isCollapsed: false,
        isArchived: false,
        createdAt: '',
        updatedAt: '',
        issues: statusIssues,
      };
    });
  }, [statuses, sprintIssuesPage, projectId, sprintId]);

  if (isDashLoading || isIssuesLoading) return <Loader />;
  if (!dashboard) return <div>Sprint not found</div>;

  const { sprint, statistics } = dashboard;

  const tabItems = [
    {
      key: 'board',
      label: 'Sprint Board',
      children: (
        <KanbanBoard
          boardId={sprintId}
          columns={kanbanColumns}
          canManage={sprint.status !== 'completed'}
          onColumnsChange={() => {}} // Local dragging update
          onIssueClick={(issue) =>
            router.push(`/workspaces/${workspaceId}/projects/${projectId}/issues#issue-${issue._id}`)
          }
          onIssueContextMenu={() => {}}
          onQuickCreate={() => {}}
          onEditColumn={() => {}}
          onDeleteColumn={() => {}}
          onArchiveColumn={() => {}}
          onAddColumn={() => {}}
        />
      ),
    },
    {
      key: 'analytics',
      label: 'Burn Charts',
      children: (
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {isBurndownLoading ? (
            <Loader />
          ) : (
            <Card title="Sprint Burndown Chart" style={{ background: 'var(--tf-color-bg-surface)' }}>
              <div style={{ height: 350 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={burndown?.dataPoints ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--tf-color-border)" />
                    <XAxis dataKey="date" stroke="var(--tf-color-text-secondary)" />
                    <YAxis label={{ value: 'Story Points', angle: -90, position: 'insideLeft' }} stroke="var(--tf-color-text-secondary)" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="ideal" stroke="#94a3b8" strokeDasharray="5 5" name="Ideal Remaining" />
                    <Line type="monotone" dataKey="actual" stroke="#6366f1" strokeWidth={2} name="Actual Remaining" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {isBurnupLoading ? (
            <Loader />
          ) : (
            <Card title="Sprint Burnup Chart" style={{ background: 'var(--tf-color-bg-surface)' }}>
              <div style={{ height: 350 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={burnup?.dataPoints ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--tf-color-border)" />
                    <XAxis dataKey="date" stroke="var(--tf-color-text-secondary)" />
                    <YAxis label={{ value: 'Story Points', angle: -90, position: 'insideLeft' }} stroke="var(--tf-color-text-secondary)" />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="totalScope" stroke="#ef4444" strokeWidth={2} name="Total Scope" />
                    <Line type="monotone" dataKey="completedScope" stroke="#10b981" strokeWidth={2} name="Completed Scope" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={sprint.name}
        subtitle={
          <Space>
            <span>Goal: {sprint.goal || 'No goal set'}</span>
            <Badge
              status={
                sprint.status === 'active'
                  ? 'processing'
                  : sprint.status === 'completed'
                  ? 'success'
                  : 'default'
              }
              text={sprint.status.toUpperCase()}
            />
          </Space>
        }
        breadcrumb={{
          items: [
            { title: 'Sprints', href: `/workspaces/${workspaceId}/projects/${projectId}/sprints` },
            { title: sprint.name },
          ],
        }}
        extra={
          <Space>
            <Button
              icon={<ArrowLeft size={14} />}
              onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints`)}
            >
              Sprint List
            </Button>
            {sprint.status === 'active' && (
              <>
                <Button type="primary" icon={<CheckCircle2 size={14} />} onClick={handleComplete}>
                  Complete Sprint
                </Button>
                <Button danger icon={<XCircle size={14} />} onClick={handleCancel}>
                  Cancel Sprint
                </Button>
              </>
            )}
            <Button onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints/${sprintId}/retro`)}>
              Retrospective
            </Button>
            <Button onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints/${sprintId}/standup`)}>
              Standup
            </Button>
          </Space>
        }
      />

      {/* Analytics stats bar */}
      <div style={{ padding: '0 24px 16px 24px' }}>
        <Row gutter={16}>
          <Col span={6}>
            <Card size="small">
              <Statistic title="Total Staged Points" value={statistics.totalPoints} suffix="SP" />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic title="Completed Points" value={statistics.completedPoints} suffix="SP" valueStyle={{ color: '#10b981' }} />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic title="Capacity Utilization" value={statistics.capacityUtilization} suffix="%" />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small">
              <Statistic title="Blocked Issues" value={statistics.blockedCount} valueStyle={{ color: '#ef4444' }} />
            </Card>
          </Col>
        </Row>
      </div>

      <div style={{ padding: '0 24px 24px 24px' }}>
        <Tabs items={tabItems} activeKey={activeTab} onChange={setActiveTab} />
      </div>
    </div>
  );
}
