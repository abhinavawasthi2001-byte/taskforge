'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Switch, Select, Button, Space, Form, Row, Col, Divider, message, Badge, Alert, Input } from 'antd';
import { Save, Bell, Mail, Smartphone, Sliders, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { notificationApi } from '@/services/notification.service';
import { projectApi } from '@/services/project.service';

export default function NotificationSettingsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [form] = Form.useForm();

  // 1. Fetch Projects for setting scoped rules
  const { data: projects } = useQuery({
    queryKey: ['workspace-projects', workspaceId],
    queryFn: () => projectApi.list({ workspaceId: workspaceId || '' }),
    enabled: !!workspaceId,
  });

  // 2. Fetch Preference config
  const { data: pref, isLoading } = useQuery({
    queryKey: ['notification-preferences', workspaceId],
    queryFn: () => notificationApi.getPreferences(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const saveMutation = useMutation({
    mutationFn: (values: any) =>
      notificationApi.updatePreferences({
        workspaceId: workspaceId || '',
        globalEmail: values.globalEmail,
        globalPush: values.globalPush,
        globalInApp: values.globalInApp,
        digest: values.digest,
        projectPreferences: values.projectPreferences || [],
      }),
    onSuccess: () => {
      message.success('Notification preferences updated successfully');
      queryClient.invalidateQueries({ queryKey: ['notification-preferences', workspaceId] });
    },
    onError: () => message.error('Failed to update preferences'),
  });

  const handleSave = async () => {
    const values = await form.validateFields();
    saveMutation.mutate(values);
  };

  if (isLoading || !pref) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Notification Settings"
        subtitle="Manage dispatch rules, email updates configurations, browser push, and project exceptions."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Notification Settings' },
          ],
        }}
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          initialValues={{
            globalEmail: pref.globalEmail,
            globalPush: pref.globalPush,
            globalInApp: pref.globalInApp,
            digest: pref.digest,
            projectPreferences: pref.projectPreferences || [],
          }}
        >
          {/* Global channels preferences */}
          <Card title="Global Delivery Channels" style={{ background: 'var(--tf-color-bg-surface)', marginBottom: 20 }}>
            <Row gutter={[16, 20]}>
              <Col span={12}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Mail size={16} color="var(--tf-color-text-secondary)" />
                    <div>
                      <div style={{ fontWeight: 600 }}>Email Notifications</div>
                      <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>Receive digests and alert updates</div>
                    </div>
                  </Space>
                  <Form.Item name="globalEmail" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Switch />
                  </Form.Item>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Smartphone size={16} color="var(--tf-color-text-secondary)" />
                    <div>
                      <div style={{ fontWeight: 600 }}>Push Notifications</div>
                      <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>Push to browser popups directly</div>
                    </div>
                  </Space>
                  <Form.Item name="globalPush" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Switch />
                  </Form.Item>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Bell size={16} color="var(--tf-color-text-secondary)" />
                    <div>
                      <div style={{ fontWeight: 600 }}>In-App Notifications</div>
                      <div style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>Bell counter unread increments</div>
                    </div>
                  </Space>
                  <Form.Item name="globalInApp" valuePropName="checked" style={{ marginBottom: 0 }}>
                    <Switch />
                  </Form.Item>
                </div>
              </Col>
              <Col span={12}>
                <Form.Item name="digest" label="Email Digest schedule" style={{ marginBottom: 0 }}>
                  <Select style={{ width: '100%' }}>
                    <Select.Option value="none">No digest (Real-time only)</Select.Option>
                    <Select.Option value="daily">Daily summary</Select.Option>
                    <Select.Option value="weekly">Weekly digest</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>
          </Card>

          {/* Project-specific rules list */}
          <Card title="Project Exceptions & Rules" style={{ background: 'var(--tf-color-bg-surface)', marginBottom: 20 }}>
            <Alert
              message="Project exceptions override global channels routing."
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />

            <Form.List name="projectPreferences">
              {(fields, { add, remove }) => {
                // Pre-populate project mapping preferences if empty
                if (fields.length === 0 && projects?.items) {
                  projects.items.forEach((p) => {
                    add({ projectId: p.id, email: true, push: true, inApp: true, type: 'all' });
                  });
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {fields.map((field) => {
                      const projId = form.getFieldValue(['projectPreferences', field.name, 'projectId']);
                      const proj = (projects?.items ?? []).find((p) => p.id === projId);

                      return (
                        <div
                          key={field.key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 16px',
                            background: 'var(--tf-color-bg-page)',
                            borderRadius: 6,
                          }}
                        >
                          <div>
                            <span style={{ fontWeight: 600 }}>{proj?.name || 'Exception Project'}</span>
                            <Form.Item name={[field.name, 'projectId']} hidden>
                              <Input />
                            </Form.Item>
                          </div>

                          <Space size="middle">
                            <Form.Item
                              name={[field.name, 'type']}
                              style={{ marginBottom: 0 }}
                            >
                              <Select style={{ width: 140 }} size="small">
                                <Select.Option value="all">All Updates</Select.Option>
                                <Select.Option value="mentions_only">Mentions only</Select.Option>
                                <Select.Option value="assigned_only">Assigned only</Select.Option>
                                <Select.Option value="none">Block all</Select.Option>
                              </Select>
                            </Form.Item>
                          </Space>
                        </div>
                      );
                    })}
                  </div>
                );
              }}
            </Form.List>
          </Card>

          <Button type="primary" htmlType="submit" icon={<Save size={14} />} loading={saveMutation.isPending}>
            Save Preferences
          </Button>
        </Form>
      </div>
    </div>
  );
}
