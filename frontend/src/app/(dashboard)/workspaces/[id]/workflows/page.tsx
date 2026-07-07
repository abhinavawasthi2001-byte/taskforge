'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, List, Space, Modal, Form, Input, Select, Tag, message, Empty } from 'antd';
import { Plus, RefreshCw, Trash2, GitPullRequest, ToggleLeft, ShieldAlert, Award } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { automationApi } from '@/services/automation.service';

export default function WorkflowsPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form] = Form.useForm();

  // Fetch Workflows
  const { data: workflows = [], isLoading, refetch } = useQuery({
    queryKey: ['workspace-workflows', workspaceId],
    queryFn: () => automationApi.listWorkflows(workspaceId || ''),
    enabled: !!workspaceId,
  });

  const createWorkflowMutation = useMutation({
    mutationFn: (values: any) =>
      automationApi.createWorkflow({
        workspaceId: workspaceId || '',
        title: values.title,
        description: values.description,
        states: ['Todo', 'In Progress', 'QA', 'Done'],
        transitions: [
          { id: 't1', name: 'Start work', fromState: 'Todo', toState: 'In Progress', requiredRoles: [] },
          { id: 't2', name: 'Submit for QA', fromState: 'In Progress', toState: 'QA', requiredRoles: [] },
          { id: 't3', name: 'Signoff Done', fromState: 'QA', toState: 'Done', requiredRoles: ['Admin', 'Manager'] },
        ],
      }),
    onSuccess: () => {
      message.success('Custom Workflow transitions template created');
      setIsCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['workspace-workflows', workspaceId] });
    },
    onError: () => message.error('Failed to create workflow template'),
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
      automationApi.updateWorkflow(id, { isPublished }),
    onSuccess: () => {
      message.success('Workflow state updated successfully');
      queryClient.invalidateQueries({ queryKey: ['workspace-workflows', workspaceId] });
    },
  });

  const deleteWorkflowMutation = useMutation({
    mutationFn: automationApi.deleteWorkflow,
    onSuccess: () => {
      message.success('Workflow deleted');
      queryClient.invalidateQueries({ queryKey: ['workspace-workflows', workspaceId] });
    },
  });

  const handleCreateWorkflow = async () => {
    const values = await form.validateFields();
    createWorkflowMutation.mutate(values);
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Custom Workflows Designer"
        subtitle="Design allowed status transition flows (e.g. from To Do to QA) and limit transitions to specific workspace roles."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: '/workspaces' },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Workflows' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Reload
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              New Workflow
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', maxWidth: 800, margin: '0 auto' }}>
        {workflows.length === 0 ? (
          <Empty description="No custom transition workflows found. Build a workflow template to override status transitions!" />
        ) : (
          <List
            dataSource={workflows}
            renderItem={(wf) => (
              <Card key={wf.id || wf._id} size="small" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <Space>
                      <GitPullRequest size={16} color="#6366f1" />
                      <strong style={{ fontSize: 14 }}>{wf.title}</strong>
                      {wf.isPublished ? (
                        <Tag color="green">PUBLISHED & ACTIVE</Tag>
                      ) : (
                        <Tag color="orange">DRAFT</Tag>
                      )}
                    </Space>
                    <p style={{ fontSize: 12, color: 'var(--tf-color-text-secondary)', marginTop: 4, marginBottom: 8 }}>
                      {wf.description || 'No description provided.'}
                    </p>

                    <div>
                      <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>ALLOWED STATES: </span>
                      {wf.states.map((st) => (
                        <Tag key={st} color="blue" style={{ fontSize: 10 }}>{st}</Tag>
                      ))}
                    </div>

                    <div style={{ marginTop: 10 }}>
                      <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)', display: 'block', marginBottom: 4 }}>RESTRICTED TRANSITIONS:</span>
                      {wf.transitions.map((t) => (
                        <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, marginBottom: 4 }}>
                          <Tag style={{ fontSize: 10 }}>{t.fromState}</Tag>
                          <span>&rarr;</span>
                          <Tag style={{ fontSize: 10 }}>{t.toState}</Tag>
                          <span style={{ color: 'var(--tf-color-text-secondary)' }}>via "{t.name}"</span>
                          {t.requiredRoles.length > 0 && (
                            <Tag color="red" style={{ fontSize: 9 }}>
                              LIMITED TO: {t.requiredRoles.join(', ')}
                            </Tag>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <Space>
                    <Button
                      size="small"
                      icon={<ToggleLeft size={12} />}
                      type={wf.isPublished ? 'default' : 'primary'}
                      onClick={() =>
                        publishMutation.mutate({
                          id: wf.id || wf._id || '',
                          isPublished: !wf.isPublished,
                        })
                      }
                    >
                      {wf.isPublished ? 'Pause' : 'Activate'}
                    </Button>
                    <Button
                      size="small"
                      danger
                      icon={<Trash2 size={12} />}
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this custom workflow? Status changes will fall back to default.')) {
                          deleteWorkflowMutation.mutate(wf.id || wf._id || '');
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
        title="Create Status Transition Workflow"
        open={isCreateOpen}
        onOk={handleCreateWorkflow}
        onCancel={() => setIsCreateOpen(false)}
        confirmLoading={createWorkflowMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="Workflow Title" rules={[{ required: true, message: 'Title is required' }]}>
            <Input placeholder="e.g. Standard Development Flow" />
          </Form.Item>
          <Form.Item name="description" label="Workflow Description">
            <Input.TextArea placeholder="Explain transition gates conditions" rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
