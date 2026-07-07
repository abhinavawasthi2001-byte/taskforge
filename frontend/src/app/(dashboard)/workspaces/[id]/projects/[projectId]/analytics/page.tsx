'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, Button, Row, Col, Empty } from 'antd';
import { RefreshCw, Zap } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { analyticsApi } from '@/services/analytics.service';
import { projectApi } from '@/services/project.service';

export default function ProjectAnalyticsPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();

  // Fetch Project Details
  const { data: project } = useQuery({
    queryKey: ['project-detail', projectId],
    queryFn: () => projectApi.getById(projectId || ''),
    enabled: !!projectId,
  });

  // Fetch Project Velocity
  const { data: velocity = [], isLoading, refetch } = useQuery({
    queryKey: ['project-velocity-analytics', projectId],
    queryFn: () => analyticsApi.getProjectVelocity(projectId || '', workspaceId || ''),
    enabled: !!projectId && !!workspaceId,
  });

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title={`${project?.name || 'Project'} Analytics`}
        subtitle="Track committed vs completed story points velocity across completed sprints."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Projects', href: `/workspaces/${workspaceId}/projects` },
            { title: project?.name || 'Project', href: `/workspaces/${workspaceId}/projects/${projectId}` },
            { title: 'Analytics' },
          ],
        }}
        extra={
          <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
            Refresh Velocity
          </Button>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 900, margin: '0 auto' }}>
        <Card
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={16} color="#6366f1" />
              <span>Sprint Velocity Trend</span>
            </div>
          }
          style={{ background: 'var(--tf-color-bg-surface)' }}
        >
          {velocity.length === 0 ? (
            <Empty description="No sprints velocity tracked yet. Start and complete a sprint to populate velocity data!" />
          ) : (
            <div style={{ width: '100%', height: 360 }}>
              <ResponsiveContainer>
                <BarChart data={velocity}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--tf-color-border)" />
                  <XAxis dataKey="sprintName" stroke="var(--tf-color-text-tertiary)" fontSize={11} />
                  <YAxis stroke="var(--tf-color-text-tertiary)" fontSize={11} label={{ value: 'Story Points', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="committed" name="Committed Points" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Completed Points" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
