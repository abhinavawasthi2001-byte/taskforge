'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Card, Button, Timeline, Avatar, Space, Segmented, Empty } from 'antd';
import { RefreshCw, Activity as ActivityIcon, Clock, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { notificationApi } from '@/services/notification.service';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export default function ActivityCenterPage() {
  const { id: workspaceId } = useParams<{ id: string }>();

  // Fetch Workspace activity logs
  const { data: activities, isLoading, refetch } = useQuery({
    queryKey: ['workspace-activity-center', workspaceId],
    queryFn: () => notificationApi.listWorkspaceActivity(workspaceId),
    enabled: !!workspaceId,
  });

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Activity Audit Center"
        subtitle="Track workspace timeline logs, issue state mutations, and project audit records."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Activity Center' },
          ],
        }}
        extra={
          <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
            Sync Timeline
          </Button>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        <Card
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ActivityIcon size={16} color="#6366f1" />
              <span>Workspace Audit Trail</span>
            </div>
          }
          style={{ background: 'var(--tf-color-bg-surface)' }}
        >
          {(!activities || activities.length === 0) ? (
            <Empty description="No activities recorded yet" />
          ) : (
            <Timeline
              mode="left"
              items={activities.map((act) => ({
                color: act.type.includes('status') ? 'blue' : act.type.includes('create') ? 'green' : 'gray',
                dot: <Clock size={12} />,
                children: (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar size="small" src={act.userId?.avatarUrl}>
                        {act.userId?.firstName?.[0] ?? 'U'}
                      </Avatar>
                      <strong style={{ fontSize: 13 }}>
                        {act.userId?.firstName} {act.userId?.lastName}
                      </strong>
                      <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>
                        {dayjs(act.createdAt).fromNow()}
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 0 28px', fontSize: 13, color: 'var(--tf-color-text-primary)' }}>
                      {act.description}
                    </p>
                  </div>
                ),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
