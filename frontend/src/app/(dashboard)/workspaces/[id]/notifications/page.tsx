'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Badge, Empty, message, Popconfirm, Tooltip } from 'antd';
import { RefreshCw, CheckCircle2, Trash2, MailOpen, AlertCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { notificationApi } from '@/services/notification.service';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export default function NotificationsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  // Fetch notifications
  const { data: notifications, isLoading, refetch } = useQuery({
    queryKey: ['workspace-notifications', workspaceId],
    queryFn: () => notificationApi.list(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const markReadMutation = useMutation({
    mutationFn: notificationApi.markRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-notifications', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count', workspaceId] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllRead(workspaceId || ''),
    onSuccess: () => {
      message.success('All notifications marked as read');
      queryClient.invalidateQueries({ queryKey: ['workspace-notifications', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count', workspaceId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: notificationApi.delete,
    onSuccess: () => {
      message.success('Notification archived');
      queryClient.invalidateQueries({ queryKey: ['workspace-notifications', workspaceId] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifications-count', workspaceId] });
    },
  });

  if (isLoading) return <Loader />;

  const items = notifications ?? [];

  return (
    <div>
      <PageHeader
        title="Notifications Center"
        subtitle="Manage alerts, workspace announcements, and collaborator assignments."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Notifications' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Refresh
            </Button>
            {items.some((n) => !n.isRead) && (
              <Button type="primary" icon={<CheckCircle2 size={14} />} onClick={() => markAllReadMutation.mutate()}>
                Mark All Read
              </Button>
            )}
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {items.length === 0 ? (
          <Empty description="No notifications received yet." style={{ marginTop: 40 }} />
        ) : (
          <List
            dataSource={items}
            renderItem={(item) => (
              <Card
                key={item.id || item._id}
                size="small"
                style={{
                  marginBottom: 10,
                  background: item.isRead ? 'var(--tf-color-bg-surface)' : 'var(--tf-color-bg-page)',
                  borderLeft: item.isRead ? '1px solid var(--tf-color-border)' : '4px solid #6366f1',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <Space>
                      {!item.isRead && <Badge status="processing" />}
                      <span style={{ fontWeight: 600 }}>{item.title}</span>
                    </Space>
                    <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                      {item.message}
                    </p>
                    <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>
                      {dayjs(item.createdAt).fromNow()}
                    </span>
                  </div>

                  <Space>
                    {!item.isRead && (
                      <Tooltip title="Mark as Read">
                        <Button
                          shape="circle"
                          size="small"
                          icon={<MailOpen size={12} />}
                          onClick={() => markReadMutation.mutate(item.id || item._id || '')}
                        />
                      </Tooltip>
                    )}
                    <Tooltip title="Archive notification">
                      <Button
                        shape="circle"
                        size="small"
                        danger
                        icon={<Trash2 size={12} />}
                        onClick={() => deleteMutation.mutate(item.id || item._id || '')}
                      />
                    </Tooltip>
                  </Space>
                </div>
              </Card>
            )}
          />
        )}
      </div>
    </div>
  );
}
