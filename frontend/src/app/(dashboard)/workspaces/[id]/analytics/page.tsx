'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, Row, Col, Space, Progress, List, Avatar, Badge, Button, Empty } from 'antd';
import { BarChart as BarChartIcon, PieChart as PieChartIcon, RefreshCw, Users, FileText, CheckCircle, TrendingUp, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { analyticsApi } from '@/services/analytics.service';

const PRIORITY_COLORS: Record<string, string> = {
  High: '#ef4444',
  Medium: '#f59e0b',
  Low: '#10b981',
};

const CHART_COLORS = ['#6366f1', '#a855f7', '#ec4899', '#3b82f6', '#14b8a6', '#f59e0b'];

export default function WorkspaceAnalyticsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();

  // Fetch Workspace Summary
  const { data: summary, isLoading: isSummaryLoading, refetch: refetchSummary } = useQuery({
    queryKey: ['workspace-analytics-summary', workspaceId],
    queryFn: () => analyticsApi.getWorkspaceSummary(workspaceId || ''),
    enabled: !!workspaceId,
  });

  // Fetch Workload capacity stats
  const { data: workload = [], isLoading: isWorkloadLoading, refetch: refetchWorkload } = useQuery({
    queryKey: ['workspace-analytics-workload', workspaceId],
    queryFn: () => analyticsApi.getWorkspaceWorkload(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const handleRefresh = () => {
    refetchSummary();
    refetchWorkload();
  };

  if (isSummaryLoading || isWorkloadLoading) return <Loader />;

  const completionRate = summary?.total ? Math.round((summary.completed / summary.total) * 100) : 0;

  // Prepare priority distribution chart data
  const priorityData = Object.entries(summary?.priorityDistribution || {}).map(([name, value]) => ({
    name,
    value,
  }));

  // Prepare status distribution chart data
  const statusData = Object.entries(summary?.statusDistribution || {}).map(([name, count]) => ({
    name,
    count,
  }));

  return (
    <div>
      <PageHeader
        title="Workspace Business Intelligence"
        subtitle="Track team workloads, priorities spread, issue completion metrics and health status."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'BI Analytics' },
          ],
        }}
        extra={
          <Button icon={<RefreshCw size={14} />} onClick={handleRefresh}>
            Reload Calculations
          </Button>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* KPI Cards Row */}
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} md={6}>
            <Card style={{ background: 'var(--tf-color-bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)', textTransform: 'uppercase' }}>Total Issues</div>
                  <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{summary?.total || 0}</div>
                </div>
                <Avatar style={{ backgroundColor: '#e0e7ff' }} icon={<FileText size={18} color="#6366f1" />} />
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card style={{ background: 'var(--tf-color-bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)', textTransform: 'uppercase' }}>Completed Issues</div>
                  <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: '#10b981' }}>{summary?.completed || 0}</div>
                </div>
                <Avatar style={{ backgroundColor: '#d1fae5' }} icon={<CheckCircle size={18} color="#10b981" />} />
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card style={{ background: 'var(--tf-color-bg-surface)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)', textTransform: 'uppercase' }}>Open / Active</div>
                  <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4, color: '#3b82f6' }}>{summary?.open || 0}</div>
                </div>
                <Avatar style={{ backgroundColor: '#dbeafe' }} icon={<TrendingUp size={18} color="#3b82f6" />} />
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card style={{ background: 'var(--tf-color-bg-surface)' }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <Progress type="circle" percent={completionRate} size={50} strokeColor="#6366f1" />
                <div>
                  <div style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)', textTransform: 'uppercase' }}>Completion Rate</div>
                  <div style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>{completionRate}% Delivered</div>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Charts Row */}
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card title="Status Distribution" style={{ background: 'var(--tf-color-bg-surface)' }}>
              {statusData.length === 0 ? (
                <Empty description="No status distribution details" />
              ) : (
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <BarChart data={statusData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--tf-color-border)" />
                      <XAxis dataKey="name" stroke="var(--tf-color-text-tertiary)" fontSize={11} />
                      <YAxis stroke="var(--tf-color-text-tertiary)" fontSize={11} />
                      <Tooltip cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }} />
                      <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </Col>

          <Col xs={24} lg={12}>
            <Card title="Priority Share" style={{ background: 'var(--tf-color-bg-surface)' }}>
              {priorityData.length === 0 ? (
                <Empty description="No priority details" />
              ) : (
                <div style={{ width: '100%', height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={priorityData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {priorityData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.name] || CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </Col>
        </Row>

        {/* Workload Section */}
        <Card
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={16} color="#6366f1" />
              <span>Team Workload & Capacity Tracker</span>
            </div>
          }
          style={{ background: 'var(--tf-color-bg-surface)' }}
        >
          {workload.length === 0 ? (
            <Empty description="No workload metrics generated yet." />
          ) : (
            <List
              grid={{ gutter: 16, xs: 1, sm: 2, md: 3 }}
              dataSource={workload}
              renderItem={(member) => {
                // Calculate utilization percent. Limit capacity to 40 hours/points
                const capacityUsage = member.estimatedHours ? Math.round((member.estimatedHours / 40) * 100) : 0;
                const statusColor = capacityUsage > 90 ? 'red' : capacityUsage > 60 ? 'orange' : 'green';

                return (
                  <List.Item>
                    <Card size="small" type="inner">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                        <Avatar src={member.avatarUrl}>
                          {member.firstName?.[0] ?? member.username?.[0] ?? 'U'}
                        </Avatar>
                        <div>
                          <strong style={{ display: 'block', fontSize: 13 }}>
                            {member.firstName} {member.lastName}
                          </strong>
                          <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>@{member.username}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--tf-color-text-secondary)' }}>Issues Assigned</span>
                          <strong>{member.totalIssues} issues</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--tf-color-text-secondary)' }}>Story Points</span>
                          <strong>{member.totalPoints} SP</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--tf-color-text-secondary)' }}>Capacity Usage (40h)</span>
                          <span style={{ color: statusColor === 'red' ? '#ef4444' : statusColor === 'orange' ? '#f59e0b' : '#10b981', fontWeight: 600 }}>
                            {member.estimatedHours || 0} hrs
                          </span>
                        </div>
                        <Progress percent={Math.min(100, capacityUsage)} status={capacityUsage > 90 ? 'exception' : 'active'} size="small" showInfo={false} />
                      </div>
                    </Card>
                  </List.Item>
                );
              }}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
