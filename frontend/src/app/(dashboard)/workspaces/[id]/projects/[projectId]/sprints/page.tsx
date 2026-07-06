'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Progress, Space, Badge, Modal, Form, Input, DatePicker, Select, message, Empty, Tooltip } from 'antd';
import { Plus, RefreshCw, Calendar, Flame, Play, HelpCircle, Eye, ArrowRight, User } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { sprintApi } from '@/services/sprint.service';
import { projectApi } from '@/services/project.service';
import { issueApi } from '@/services/issue.service';
import dayjs from 'dayjs';

export default function SprintPlanningPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form] = Form.useForm();

  // 1. Fetch Sprints
  const { data: sprints, isLoading: isSprintsLoading, refetch: refetchSprints } = useQuery({
    queryKey: ['sprints', projectId],
    queryFn: () => sprintApi.list(projectId),
    enabled: !!projectId,
  });

  // 2. Fetch Backlog Issues (Issues not in any active/planning sprint)
  const { data: backlogIssues, isLoading: isBacklogLoading, refetch: refetchBacklog } = useQuery({
    queryKey: ['backlog-issues-planning', projectId],
    queryFn: () =>
      issueApi.list({
        workspaceId,
        projectId,
        limit: 100,
        sprintId: 'null', // Backlog items
      }),
    enabled: !!projectId,
  });

  const activeSprint = sprints?.find((s) => s.status === 'active');
  const plannedSprints = sprints?.filter((s) => s.status === 'planning') ?? [];
  const completedSprints = sprints?.filter((s) => s.status === 'completed') ?? [];

  // Create sprint mutation
  const createMutation = useMutation({
    mutationFn: sprintApi.create,
    onSuccess: () => {
      message.success('Sprint created successfully');
      setIsCreateOpen(false);
      form.resetFields();
      queryClient.invalidateQueries({ queryKey: ['sprints', projectId] });
    },
    onError: () => message.error('Failed to create sprint'),
  });

  // Start sprint mutation
  const startMutation = useMutation({
    mutationFn: sprintApi.start,
    onSuccess: (activeS) => {
      message.success('Sprint started!');
      queryClient.invalidateQueries({ queryKey: ['sprints', projectId] });
      router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints/${activeS.id}`);
    },
    onError: (err: any) => message.error(err.response?.data?.message || 'Failed to start sprint'),
  });

  // Add issue to sprint mutation
  const addIssuesMutation = useMutation({
    mutationFn: (payload: { sprintId: string; issueIds: string[] }) =>
      sprintApi.addIssues(payload.sprintId, payload.issueIds),
    onSuccess: () => {
      message.success('Issues assigned to sprint');
      queryClient.invalidateQueries({ queryKey: ['sprints', projectId] });
      queryClient.invalidateQueries({ queryKey: ['backlog-issues-planning', projectId] });
    },
    onError: () => message.error('Failed to assign issues'),
  });

  const handleCreate = async () => {
    const values = await form.validateFields();
    createMutation.mutate({
      projectId: projectId as any,
      workspaceId: workspaceId as any,
      name: values.name,
      goal: values.goal ?? '',
      description: values.description ?? '',
      startDate: values.range?.[0] ? values.range[0].toISOString() : null,
      endDate: values.range?.[1] ? values.range[1].toISOString() : null,
      durationWeeks: values.durationWeeks ?? 2,
      capacityPoints: values.capacityPoints ?? 30,
    });
  };

  const handleStartSprint = (sprintId: string) => {
    startMutation.mutate(sprintId);
  };

  const handleAssignToSprint = (issueId: string, sprintId: string) => {
    addIssuesMutation.mutate({ sprintId, issueIds: [issueId] });
  };

  const renderBacklog = () => {
    const items = backlogIssues?.items ?? [];
    if (items.length === 0) {
      return <Empty description="Backlog is empty" style={{ margin: '32px 0' }} />;
    }
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((issue) => (
          <Card
            key={issue.id}
            size="small"
            style={{ background: 'var(--tf-color-bg-surface)' }}
          >
            <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <Space>
                  <span style={{ fontWeight: 600, color: 'var(--tf-color-text-secondary)' }}>{issue.key}</span>
                  <span>{issue.title}</span>
                </Space>
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  {issue.storyPoints !== null && (
                    <Badge count={`${issue.storyPoints} SP`} style={{ background: '#1e293b', color: '#94a3b8' }} />
                  )}
                  <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)', textTransform: 'capitalize' }}>
                    Type: {issue.issueType}
                  </span>
                </div>
              </div>
              <Select
                placeholder="Assign to Sprint"
                size="small"
                style={{ width: 140 }}
                onChange={(val) => handleAssignToSprint(issue.id, val)}
              >
                {sprints?.filter((s) => s.status === 'planning' || s.status === 'active').map((s) => (
                  <Select.Option key={s.id} value={s.id}>
                    {s.name}
                  </Select.Option>
                ))}
              </Select>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  if (isSprintsLoading || isBacklogLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Agile Sprint Planning"
        subtitle="Manage sprints backlog grooming, commit issue points, and allocate capacity metrics."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: `/workspaces` },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Project', href: `/workspaces/${workspaceId}/projects/${projectId}` },
            { title: 'Sprints' },
          ],
        }}
        extra={
          <Space>
            <Button
              icon={<RefreshCw size={14} />}
              onClick={() => {
                refetchSprints();
                refetchBacklog();
              }}
            >
              Refresh
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsCreateOpen(true)}>
              Create Sprint
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>
        {/* Sprint planning column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Active Sprint Section */}
          <Card title="Active Sprint" style={{ background: 'var(--tf-color-bg-surface)' }}>
            {activeSprint ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: 0 }}>{activeSprint.name}</h3>
                    <p style={{ margin: '4px 0', fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                      Goal: {activeSprint.goal || 'No goal set'}
                    </p>
                  </div>
                  <Button
                    type="primary"
                    icon={<Eye size={14} />}
                    onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints/${activeSprint.id}`)}
                  >
                    View Sprint
                  </Button>
                </div>
                <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)' }}>DATES</span>
                    <div style={{ fontWeight: 600 }}>
                      {activeSprint.startDate ? dayjs(activeSprint.startDate).format('MMM D, YYYY') : '-'} to{' '}
                      {activeSprint.endDate ? dayjs(activeSprint.endDate).format('MMM D, YYYY') : '-'}
                    </div>
                  </div>
                  <div style={{ width: 120 }}>
                    <span style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)' }}>CAPACITY</span>
                    <div style={{ fontWeight: 600 }}>{activeSprint.capacityPoints} SP</div>
                  </div>
                </div>
              </div>
            ) : (
              <Empty description="No active sprint on this project" />
            )}
          </Card>

          {/* Planned Sprints */}
          <Card title="Planned Sprints" style={{ background: 'var(--tf-color-bg-surface)' }}>
            {plannedSprints.length === 0 ? (
              <Empty description="No planned sprints. Create one to start staging work." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {plannedSprints.map((sprint) => (
                  <Card key={sprint.id} size="small" type="inner">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h4 style={{ margin: 0 }}>{sprint.name}</h4>
                        <span style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)' }}>
                          Target Capacity: {sprint.capacityPoints} Story Points
                        </span>
                      </div>
                      <Space>
                        <Button
                          size="small"
                          icon={<Play size={12} />}
                          type="primary"
                          onClick={() => handleStartSprint(sprint.id)}
                        >
                          Start Sprint
                        </Button>
                        <Button
                          size="small"
                          onClick={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/sprints/${sprint.id}`)}
                        >
                          Details
                        </Button>
                      </Space>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Backlog staging column */}
        <div>
          <Card title="Staged Backlog" style={{ height: '100%', maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }}>
            {renderBacklog()}
          </Card>
        </div>
      </div>

      {/* Create Sprint Modal */}
      <Modal
        title="Create Planning Sprint"
        open={isCreateOpen}
        onOk={handleCreate}
        onCancel={() => setIsCreateOpen(false)}
        confirmLoading={createMutation.isPending}
      >
        <Form form={form} layout="vertical" initialValues={{ durationWeeks: 2, capacityPoints: 30 }}>
          <Form.Item
            name="name"
            label="Sprint Name"
            rules={[{ required: true, message: 'Name is required' }]}
          >
            <Input placeholder="e.g. Sprint 1" />
          </Form.Item>

          <Form.Item name="goal" label="Sprint Goal">
            <Input placeholder="Goal to focus on during this cycle…" />
          </Form.Item>

          <Form.Item name="range" label="Target Date Range">
            <DatePicker.RangePicker style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item name="capacityPoints" label="Capacity Target (Story Points)">
            <Input type="number" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
