'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Modal, Form, Input, Select, Tag, Checkbox, message, Empty } from 'antd';
import { Plus, RefreshCw, Trash2, Globe, Activity, ShieldAlert, Award } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { automationApi } from '@/services/automation.service';
import dayjs from 'dayjs';

export default function WebhooksPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLogsOpen, setIsLogsOpen] = useState(false);
  const [selectedWebhookId, setSelectedWebhookId] = useState<string | null>(null);

  const [form] = Form.useForm();

  // Fetch Webhooks
  const { data: webhooks = [], isLoading, refetch } = useQuery({
    queryKey: ['workspace-webhooks', workspaceId],
    queryFn: () => automationApi.listWebhooks(workspaceId || ''),
    enabled: !!workspaceId,
  });

  // Fetch Logs
  const { data: logs = [], refetch: refetchLogs } = useQuery({
    queryKey: ['webhook-logs', selectedWebhookId],
    queryFn: () => automationApi.getWebhookLogs(selectedWebhookId || ''),
    enabled: !!selectedWebhookId,
  });

  const createWebhookMutation = useMutation({
    mutationFn: (values: any) =>
      automationApi.createWebhook({
        workspaceId: workspaceId || '',
        url: values.url,
        secretToken: values.secretToken,
        events: values.events,
      }),
    onSuccess: () => {
      message.success('Webhook registered successfully');
      setIsCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-webhooks', workspaceId] });
    },
    onError: () => message.error('Failed to register webhook'),
  });

  const deleteWebhookMutation = useMutation({
    mutationFn: automationApi.deleteWebhook,
    onSuccess: () => {
      message.success('Webhook deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-webhooks', workspaceId] });
    },
  });

  const handleCreateWebhook = async () => {
    const values = await form.validateFields();
    createWebhookMutation.mutate(values);
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Webhooks Settings"
        subtitle="Manage target URLs to receive real-time notifications about workspace events."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Webhooks' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Reload
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              Register Webhook
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {webhooks.length === 0 ? (
          <Empty description="No webhooks registered for this workspace yet." />
        ) : (
          <List
            dataSource={webhooks}
            renderItem={(webhook) => (
              <Card key={webhook.id || webhook._id} size="small" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Space>
                      <Globe size={16} color="#6366f1" />
                      <strong style={{ fontSize: 14 }}>{webhook.url}</strong>
                      {webhook.isActive ? <Tag color="green">ACTIVE</Tag> : <Tag color="orange">PAUSED</Tag>}
                    </Space>
                    <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)', marginTop: 6 }}>
                      Secret Token: <code>{webhook.secretToken.substring(0, 4)}••••••••</code>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>SUBSCRIBED EVENTS: </span>
                      {webhook.events.map((ev) => (
                        <Tag key={ev} color="cyan" style={{ fontSize: 10 }}>{ev}</Tag>
                      ))}
                    </div>
                  </div>

                  <Space>
                    <Button
                      size="small"
                      icon={<Activity size={12} />}
                      onClick={() => {
                        setSelectedWebhookId(webhook.id || webhook._id || null);
                        setIsLogsOpen(true);
                        refetchLogs();
                      }}
                    >
                      View Logs
                    </Button>
                    <Button
                      danger
                      size="small"
                      icon={<Trash2 size={12} />}
                      onClick={() => {
                        if (confirm('Delete this webhook and all delivery history logs?')) {
                          deleteWebhookMutation.mutate(webhook.id || webhook._id || '');
                        }
                      }}
                    />
                  </Space>
                </div>
              </Card>
            )}
          />
        )}
      </div>

      <Modal
        title="Register Outgoing Webhook URL"
        open={isCreateOpen}
        onOk={handleCreateWebhook}
        onCancel={() => setIsCreateOpen(false)}
        confirmLoading={createWebhookMutation.isPending}
      >
        <Form form={form} layout="vertical" initialValues={{ events: ['issue.created', 'issue.updated'] }}>
          <Form.Item
            name="url"
            label="Webhook URL"
            rules={[{ required: true, message: 'URL destination is required' }, { type: 'url', message: 'Enter a valid URL' }]}
          >
            <Input placeholder="e.g. https://api.myfirm.com/taskforge-hook" />
          </Form.Item>
          <Form.Item
            name="secretToken"
            label="Secret Verification Token"
            rules={[{ required: true, message: 'Verification secret is required' }]}
          >
            <Input placeholder="e.g. super-secret-string-key" />
          </Form.Item>
          <Form.Item name="events" label="Subscribed Events" rules={[{ required: true }]}>
            <Select mode="multiple">
              <Select.Option value="issue.created">Issue Created</Select.Option>
              <Select.Option value="issue.updated">Issue Updated</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Outgoing Webhooks Delivery Logs"
        open={isLogsOpen}
        onCancel={() => {
          setIsLogsOpen(false);
          setSelectedWebhookId(null);
        }}
        footer={null}
        width={650}
      >
        <div style={{ maxHeight: 400, overflowY: 'auto', marginTop: 12 }}>
          {logs.length === 0 ? (
            <Empty description="No webhooks sent to this URL yet." />
          ) : (
            <List
              dataSource={logs}
              renderItem={(log) => (
                <Card size="small" style={{ marginBottom: 8 }} bodyStyle={{ padding: '8px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <Space>
                        <Tag color={log.status === 'success' ? 'green' : 'red'}>{log.responseCode || 500}</Tag>
                        <strong>{log.event}</strong>
                      </Space>
                      <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)', marginTop: 4 }}>
                        Delivered on {dayjs(log.createdAt).format('MMM DD, hh:mm:ss A')}
                      </div>
                    </div>
                  </div>
                </Card>
              )}
            />
          )}
        </div>
      </Modal>
    </div>
  );
}
