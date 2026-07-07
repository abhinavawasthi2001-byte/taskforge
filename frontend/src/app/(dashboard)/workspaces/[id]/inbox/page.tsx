'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Tabs, Badge, Avatar, Tooltip, Drawer, message, Empty } from 'antd';
import { Mail, Star, Inbox as InboxIcon, Bell, CheckSquare, Eye, ArrowRight, Bookmark, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { notificationApi } from '@/services/notification.service';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export default function InboxPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('unread');
  const [selectedInboxId, setSelectedInboxId] = useState<string | null>(null);

  // 1. Fetch Inbox Items
  const { data: inboxItems, isLoading, refetch } = useQuery({
    queryKey: ['workspace-inbox', workspaceId],
    queryFn: () => notificationApi.listInbox(workspaceId),
    enabled: !!workspaceId,
  });

  // Toggle Star
  const starMutation = useMutation({
    mutationFn: (payload: { id: string; isStarred: boolean }) =>
      notificationApi.toggleStar(payload.id, payload.isStarred),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-inbox', workspaceId] });
    },
  });

  // Toggle Read
  const readMutation = useMutation({
    mutationFn: (payload: { id: string; isRead: boolean }) =>
      notificationApi.toggleRead(payload.id, payload.isRead),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace-inbox', workspaceId] });
    },
  });

  // Toggle Archive
  const archiveMutation = useMutation({
    mutationFn: (payload: { id: string; isArchived: boolean }) =>
      notificationApi.toggleArchive(payload.id, payload.isArchived),
    onSuccess: () => {
      message.success('Item archived');
      queryClient.invalidateQueries({ queryKey: ['workspace-inbox', workspaceId] });
    },
  });

  if (isLoading) return <Loader />;

  // Filter items locally based on tab
  const items = inboxItems ?? [];
  const filteredItems = items.filter((item) => {
    if (activeTab === 'unread') return !item.isRead && !item.isArchived;
    if (activeTab === 'starred') return item.isStarred && !item.isArchived;
    if (activeTab === 'assigned') return item.type === 'assigned' && !item.isArchived;
    if (activeTab === 'mention') return item.type === 'mention' && !item.isArchived;
    if (activeTab === 'watching') return item.type === 'watching' && !item.isArchived;
    if (activeTab === 'archived') return item.isArchived;
    return !item.isArchived; // default fallback
  });

  const selectedItem = items.find((i) => (i.id || i._id) === selectedInboxId);

  const tabItems = [
    { key: 'unread', label: 'Unread', icon: <Mail size={14} /> },
    { key: 'starred', label: 'Starred', icon: <Star size={14} /> },
    { key: 'assigned', label: 'Assigned to me', icon: <CheckSquare size={14} /> },
    { key: 'mention', label: 'Mentions', icon: <InboxIcon size={14} /> },
    { key: 'watching', label: 'Watching', icon: <Eye size={14} /> },
    { key: 'archived', label: 'Archived', icon: <Bookmark size={14} /> },
  ].map((t) => ({
    key: t.key,
    label: (
      <Space>
        {t.icon}
        <span>{t.label}</span>
      </Space>
    ),
  }));

  return (
    <div>
      <PageHeader
        title="Inbox Dashboard"
        subtitle="Consolidate assignees updates, watches list alerts, and starred issue notifications."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Inbox' },
          ],
        }}
        extra={
          <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
            Sync Inbox
          </Button>
        }
      />

      <div style={{ padding: '0 24px 24px 24px' }}>
        <Tabs items={tabItems} activeKey={activeTab} onChange={setActiveTab} style={{ marginBottom: 16 }} />

        {filteredItems.length === 0 ? (
          <Empty description={`No items in ${activeTab}`} style={{ marginTop: 40 }} />
        ) : (
          <List
            dataSource={filteredItems}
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
                  <div
                    style={{ cursor: 'pointer', flex: 1 }}
                    onClick={() => setSelectedInboxId(item.id || item._id || null)}
                  >
                    <Space>
                      <span style={{ fontWeight: 700, color: 'var(--tf-color-text-secondary)' }}>
                        {item.issueId?.key}
                      </span>
                      <span style={{ fontWeight: 600 }}>{item.issueId?.title}</span>
                      <Badge count={item.type.toUpperCase()} style={{ backgroundColor: '#475569' }} />
                    </Space>
                    <div style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)', marginTop: 4 }}>
                      Updated {dayjs(item.updatedAt).fromNow()}
                    </div>
                  </div>

                  <Space>
                    <Button
                      type="text"
                      size="small"
                      icon={
                        <Star
                          size={14}
                          style={{
                            fill: item.isStarred ? '#f59e0b' : 'transparent',
                            color: item.isStarred ? '#f59e0b' : 'var(--tf-color-text-secondary)',
                          }}
                        />
                      }
                      onClick={() => starMutation.mutate({ id: item.id || item._id || '', isStarred: !item.isStarred })}
                    />
                    <Button
                      size="small"
                      onClick={() => readMutation.mutate({ id: item.id || item._id || '', isRead: !item.isRead })}
                    >
                      {item.isRead ? 'Mark Unread' : 'Mark Read'}
                    </Button>
                    {!item.isArchived && (
                      <Button
                        size="small"
                        type="text"
                        onClick={() => archiveMutation.mutate({ id: item.id || item._id || '', isArchived: true })}
                      >
                        Archive
                      </Button>
                    )}
                  </Space>
                </div>
              </Card>
            )}
          />
        )}
      </div>

      {/* Side preview panel / split view side-panel */}
      <Drawer
        title={selectedItem?.issueId?.title ? `${selectedItem?.issueId?.key} - ${selectedItem?.issueId?.title}` : 'Issue Details'}
        open={!!selectedInboxId}
        onClose={() => setSelectedInboxId(null)}
        width={500}
      >
        {selectedItem && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
              <Badge status="processing" text={(selectedItem.issueId as any)?.statusId?.name} />
              <Button
                type="primary"
                icon={<ArrowRight size={12} />}
                onClick={() => {
                  setSelectedInboxId(null);
                  router.push(`/workspaces/${workspaceId}/projects/${(selectedItem.issueId as any).projectId}/issues#issue-${(selectedItem.issueId as any)._id || (selectedItem.issueId as any).id}`);
                }}
              >
                Go to Issue page
              </Button>
            </div>

            <h4 style={{ marginBottom: 6 }}>Description</h4>
            <p style={{ color: 'var(--tf-color-text-secondary)', fontSize: 13 }}>
              {(selectedItem.issueId as any)?.description || 'No description provided.'}
            </p>

            <h4 style={{ marginTop: 20, marginBottom: 6 }}>Metadata</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <span style={{ color: 'var(--tf-color-text-tertiary)', fontSize: 12 }}>ASSIGNEE: </span>
                <span>
                  {(selectedItem.issueId as any)?.assigneeId
                    ? `${(selectedItem.issueId as any).assigneeId.firstName} ${(selectedItem.issueId as any).assigneeId.lastName}`
                    : 'Unassigned'}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--tf-color-text-tertiary)', fontSize: 12 }}>PRIORITY: </span>
                <span>{(selectedItem.issueId as any)?.priorityId?.name || 'None'}</span>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
