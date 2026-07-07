'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Form, Input, Checkbox, Modal, Space, Avatar, message, Empty, Alert } from 'antd';
import { Megaphone, Pin, Plus, RefreshCw, Trash2, Calendar } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { notificationApi } from '@/services/notification.service';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export default function AnnouncementsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isAnnounceOpen, setIsAnnounceOpen] = useState(false);
  const [form] = Form.useForm();

  // Fetch announcements
  const { data: announcements, isLoading, refetch } = useQuery({
    queryKey: ['workspace-announcements', workspaceId],
    queryFn: () => notificationApi.listAnnouncements(workspaceId),
    enabled: !!workspaceId,
  });

  const publishMutation = useMutation({
    mutationFn: (values: any) =>
      notificationApi.createAnnouncement({
        workspaceId,
        title: values.title,
        content: values.content,
        isPinned: values.isPinned ?? false,
      }),
    onSuccess: () => {
      message.success('Announcement published and sent to members!');
      setIsAnnounceOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-announcements', workspaceId] });
    },
    onError: () => message.error('Failed to publish announcement'),
  });

  const deleteMutation = useMutation({
    mutationFn: notificationApi.deleteAnnouncement,
    onSuccess: () => {
      message.success('Announcement deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-announcements', workspaceId] });
    },
  });

  const handlePublish = async () => {
    const values = await form.validateFields();
    publishMutation.mutate(values);
  };

  if (isLoading) return <Loader />;

  // Display pinned announcements at the top
  const pinnedList = announcements?.filter((a) => a.isPinned) ?? [];
  const standardList = announcements?.filter((a) => !a.isPinned) ?? [];

  return (
    <div>
      <PageHeader
        title="Workspace Announcements & Feeds"
        subtitle="Publish pinnable updates, project announcements, and alert teams."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Announcements' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Refresh
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsAnnounceOpen(true)}>
              Publish Announcement
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Pinned alerts section */}
        {pinnedList.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Pin size={16} color="#eab308" style={{ fill: '#eab308' }} />
              <span>Pinned Announcements</span>
            </h3>
            {pinnedList.map((ann) => (
              <Alert
                key={ann.id || ann._id}
                message={ann.title}
                description={
                  <div>
                    <p style={{ margin: '4px 0', fontSize: 13 }}>{ann.content}</p>
                    <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>
                      Published {dayjs(ann.createdAt).fromNow()} by {ann.userId?.firstName} {ann.userId?.lastName}
                    </span>
                  </div>
                }
                type="warning"
                showIcon
                action={
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<Trash2 size={12} />}
                    onClick={() => {
                      if (confirm('Delete this announcement?')) deleteMutation.mutate(ann.id || ann._id || '');
                    }}
                  />
                }
              />
            ))}
          </div>
        )}

        {/* Feeds list */}
        <Card title="Activity Feed Announcement Logs" style={{ background: 'var(--tf-color-bg-surface)' }}>
          {(standardList.length === 0 && pinnedList.length === 0) ? (
            <Empty description="No announcements posted yet" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {standardList.map((ann) => (
                <Card key={ann.id || ann._id} size="small" type="inner">
                  <div style={{ display: 'flex', gap: 12 }}>
                    <Avatar size="small" src={ann.userId?.avatarUrl}>
                      {ann.userId?.firstName?.[0] ?? 'U'}
                    </Avatar>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ margin: 0 }}>{ann.title}</h4>
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<Trash2 size={12} />}
                          onClick={() => {
                            if (confirm('Delete this?')) deleteMutation.mutate(ann.id || ann._id || '');
                          }}
                        />
                      </div>
                      <p style={{ margin: '6px 0', fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                        {ann.content}
                      </p>
                      <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>
                        Posted {dayjs(ann.createdAt).fromNow()} by {ann.userId?.firstName} {ann.userId?.lastName}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Modal
        title="Publish Pinned Announcement"
        open={isAnnounceOpen}
        onOk={handlePublish}
        onCancel={() => setIsAnnounceOpen(false)}
        confirmLoading={publishMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Announcement Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input placeholder="e.g. Server Maintenance window scheduled" />
          </Form.Item>

          <Form.Item name="content" label="Content message" rules={[{ required: true, message: 'Message content is required' }]}>
            <Input.TextArea rows={4} placeholder="Summary of changes, timings, action items for team members…" />
          </Form.Item>

          <Form.Item name="isPinned" valuePropName="checked">
            <Checkbox>Pin this announcement at the top of workspace dashboard feeds</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
