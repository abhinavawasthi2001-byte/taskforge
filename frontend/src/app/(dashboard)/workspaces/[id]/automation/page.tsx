'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Modal, Form, Input, Select, Tag, Switch, message, Empty } from 'antd';
import { Plus, RefreshCw, Trash2, Cpu, ArrowRight, Eye, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { automationApi } from '@/services/automation.service';

export default function AutomationPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form] = Form.useForm();

  // Fetch Rules
  const { data: rules = [], isLoading, refetch } = useQuery({
    queryKey: ['workspace-automation-rules', workspaceId],
    queryFn: () => automationApi.listRules(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const createRuleMutation = useMutation({
    mutationFn: (values: any) =>
      automationApi.createRule({
        workspaceId: workspaceId || '',
        title: values.title,
        trigger: values.trigger,
        conditions: [
          { field: values.condField, operator: values.condOperator, value: values.condValue },
        ],
        actions: [
          { type: values.actType, value: values.actValue },
        ],
      }),
    onSuccess: () => {
      message.success('Automation rule created successfully');
      setIsCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-automation-rules', workspaceId] });
    },
    onError: () => message.error('Failed to create rule'),
  });

  const toggleRuleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      automationApi.updateRule(id, { isActive }),
    onSuccess: () => {
      message.success('Rule state updated');
      queryClient.invalidateQueries({ queryKey: ['workspace-automation-rules', workspaceId] });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: automationApi.deleteRule,
    onSuccess: () => {
      message.success('Automation rule deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-automation-rules', workspaceId] });
    },
  });

  const handleCreateRule = async () => {
    const values = await form.validateFields();
    createRuleMutation.mutate(values);
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Trigger-Condition-Action Automation Rules"
        subtitle="Automate tasks and status updates. E.g. when an issue is created, if it is priority High, assign it to a team lead."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Automation' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Reload
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              New Automation Rule
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {rules.length === 0 ? (
          <Empty description="No automation rules built. Create a rule to start automating your workspace!" />
        ) : (
          <List
            dataSource={rules}
            renderItem={(rule) => (
              <Card key={rule.id || rule._id} size="small" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Space>
                      <Cpu size={16} color="#6366f1" />
                      <strong style={{ fontSize: 14 }}>{rule.title}</strong>
                      {rule.isActive ? <Tag color="green">ACTIVE</Tag> : <Tag color="orange">PAUSED</Tag>}
                    </Space>

                    <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 12 }}>
                        <span style={{ color: 'var(--tf-color-text-tertiary)' }}>WHEN: </span>
                        <Tag color="magenta">{rule.trigger.toUpperCase().replace('_', ' ')}</Tag>
                      </div>

                      {rule.conditions && rule.conditions.length > 0 && (
                        <div style={{ fontSize: 12 }}>
                          <span style={{ color: 'var(--tf-color-text-tertiary)' }}>IF: </span>
                          {rule.conditions.map((c, i) => (
                            <span key={i}>
                              <Tag color="cyan">{c.field}</Tag>
                              <strong style={{ margin: '0 4px' }}>{c.operator}</strong>
                              <Tag color="blue">"{c.value}"</Tag>
                            </span>
                          ))}
                        </div>
                      )}

                      <div style={{ fontSize: 12 }}>
                        <span style={{ color: 'var(--tf-color-text-tertiary)' }}>THEN: </span>
                        {rule.actions.map((a, i) => (
                          <span key={i}>
                            <Tag color="purple">{a.type.replace('_', ' ')}</Tag>
                            <span style={{ margin: '0 4px' }}>to</span>
                            <Tag color="geekblue">"{a.value}"</Tag>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Space>
                    <Switch
                      checked={rule.isActive}
                      onChange={(checked) =>
                        toggleRuleMutation.mutate({
                          id: rule.id || rule._id || '',
                          isActive: checked,
                        })
                      }
                    />
                    <Button
                      size="small"
                      danger
                      icon={<Trash2 size={12} />}
                      onClick={() => {
                        if (confirm('Delete this automation rule?')) {
                          deleteRuleMutation.mutate(rule.id || rule._id || '');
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
        title="Create Automation Rule"
        open={isCreateOpen}
        onOk={handleCreateRule}
        onCancel={() => setIsCreateOpen(false)}
        confirmLoading={createRuleMutation.isPending}
      >
        <Form form={form} layout="vertical" initialValues={{ trigger: 'issue_created', condOperator: 'equals' }}>
          <Form.Item name="title" label="Rule Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input placeholder="e.g. Auto assign high priority issues" />
          </Form.Item>

          <Form.Item name="trigger" label="Trigger Event" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="issue_created">Issue Created</Select.Option>
              <Select.Option value="status_changed">Issue Status Changed</Select.Option>
              <Select.Option value="comment_added">Comment Added</Select.Option>
            </Select>
          </Form.Item>

          <fieldset style={{ border: '1px solid var(--tf-color-border)', borderRadius: 8, padding: 12, marginBottom: 16 }}>
            <legend style={{ padding: '0 6px', fontSize: 12, fontWeight: 600 }}>Rule Conditions (IF)</legend>
            <Form.Item name="condField" label="Field key" rules={[{ required: true, message: 'Required' }]}>
              <Select>
                <Select.Option value="title">Issue Title</Select.Option>
                <Select.Option value="description">Issue Description</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="condOperator" label="Condition Operator" rules={[{ required: true }]}>
              <Select>
                <Select.Option value="equals">Equals</Select.Option>
                <Select.Option value="contains">Contains substring</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="condValue" label="Compare value" rules={[{ required: true, message: 'Compare value is required' }]}>
              <Input placeholder="e.g. [Urgent]" />
            </Form.Item>
          </fieldset>

          <fieldset style={{ border: '1px solid var(--tf-color-border)', borderRadius: 8, padding: 12, marginBottom: 16 }}>
            <legend style={{ padding: '0 6px', fontSize: 12, fontWeight: 600 }}>Rule Action (THEN)</legend>
            <Form.Item name="actType" label="Action Type" rules={[{ required: true }]}>
              <Select>
                <Select.Option value="change_priority">Change Priority</Select.Option>
                <Select.Option value="change_status">Change Status</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="actValue" label="Target database ID (Status/Priority ID)" rules={[{ required: true, message: 'Target value ID is required' }]}>
              <Input placeholder="Enter status or priority database ID" />
            </Form.Item>
          </fieldset>
        </Form>
      </Modal>
    </div>
  );
}
