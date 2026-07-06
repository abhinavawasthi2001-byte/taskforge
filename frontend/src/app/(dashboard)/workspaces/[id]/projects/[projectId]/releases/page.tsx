'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Form, Input, DatePicker, Select, Space, Row, Col, Badge, List, message, Modal, Empty, Timeline } from 'antd';
import { Plus, RefreshCw, Send, Calendar, CheckCircle2, ChevronRight, FileText } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { sprintApi } from '@/services/sprint.service';
import dayjs from 'dayjs';

export default function ReleasesPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const queryClient = useQueryClient();

  const [isVersionOpen, setIsVersionOpen] = useState(false);
  const [isReleaseOpen, setIsReleaseOpen] = useState(false);
  const [activePublishReleaseId, setActivePublishReleaseId] = useState<string | null>(null);
  const [releaseNotesText, setReleaseNotesText] = useState('');

  const [versionForm] = Form.useForm();
  const [releaseForm] = Form.useForm();

  // 1. Fetch versions
  const { data: versions, isLoading: isVersionsLoading } = useQuery({
    queryKey: ['project-versions', projectId],
    queryFn: () => sprintApi.listVersions(projectId),
    enabled: !!projectId,
  });

  // 2. Fetch releases
  const { data: releases, isLoading: isReleasesLoading, refetch } = useQuery({
    queryKey: ['project-releases', projectId],
    queryFn: () => sprintApi.listReleases(projectId),
    enabled: !!projectId,
  });

  // Create version mutation
  const createVersionMutation = useMutation({
    mutationFn: sprintApi.createVersion,
    onSuccess: () => {
      message.success('Version registered successfully');
      setIsVersionOpen(false);
      versionForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ['project-versions', projectId] });
    },
    onError: (err: any) => message.error(err.response?.data?.message || 'Failed to register version'),
  });

  // Create release mutation
  const createReleaseMutation = useMutation({
    mutationFn: sprintApi.createRelease,
    onSuccess: () => {
      message.success('Release scheduled successfully');
      setIsReleaseOpen(false);
      releaseForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ['project-releases', projectId] });
    },
    onError: () => message.error('Failed to schedule release'),
  });

  // Publish release mutation
  const publishReleaseMutation = useMutation({
    mutationFn: (payload: { id: string; notes?: string }) =>
      sprintApi.publishRelease(payload.id, payload.notes),
    onSuccess: () => {
      message.success('Release published!');
      setActivePublishReleaseId(null);
      setReleaseNotesText('');
      queryClient.invalidateQueries({ queryKey: ['project-releases', projectId] });
      queryClient.invalidateQueries({ queryKey: ['project-versions', projectId] });
    },
    onError: () => message.error('Failed to publish release'),
  });

  const handleCreateVersion = async () => {
    const values = await versionForm.validateFields();
    createVersionMutation.mutate({
      projectId,
      name: values.name,
      description: values.description || '',
    });
  };

  const handleCreateRelease = async () => {
    const values = await releaseForm.validateFields();
    createReleaseMutation.mutate({
      projectId,
      versionId: values.versionId ? values.versionId : null,
      name: values.name,
      description: values.description || '',
      targetDate: values.targetDate ? values.targetDate.toISOString() : null,
    });
  };

  const handlePublish = () => {
    if (!activePublishReleaseId) return;
    publishReleaseMutation.mutate({
      id: activePublishReleaseId,
      notes: releaseNotesText,
    });
  };

  if (isVersionsLoading || isReleasesLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Releases & Version Management"
        subtitle="Publish semantic versions, draft changelog release notes, and timeline cycles."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: `/workspaces` },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Project', href: `/workspaces/${workspaceId}/projects/${projectId}` },
            { title: 'Releases' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Refresh
            </Button>
            <Button icon={<Plus size={14} />} onClick={() => setIsVersionOpen(true)}>
              New Version
            </Button>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setIsReleaseOpen(true)}>
              Schedule Release
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px' }}>
        <Row gutter={24}>
          {/* Timeline releases */}
          <Col span={15}>
            <Card title="Scheduled Releases Timeline" style={{ background: 'var(--tf-color-bg-surface)' }}>
              {(!releases || releases.length === 0) ? (
                <Empty description="No releases scheduled yet" />
              ) : (
                <Timeline
                  items={releases.map((rel) => ({
                    color: rel.status === 'released' ? 'green' : 'blue',
                    dot: rel.status === 'released' ? <CheckCircle2 size={16} /> : undefined,
                    children: (
                      <Card size="small" style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between' }}>
                          <div>
                            <Space>
                              <h4 style={{ margin: 0 }}>{rel.name}</h4>
                              {rel.versionId && (
                                <Badge
                                  count={(rel.versionId as any).name}
                                  style={{ backgroundColor: '#6366f1' }}
                                />
                              )}
                              <Badge status={rel.status === 'released' ? 'success' : 'processing'} text={rel.status.toUpperCase()} />
                            </Space>
                            <p style={{ margin: '4px 0', fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
                              {rel.description || 'No description'}
                            </p>
                            {rel.targetDate && (
                              <span style={{ fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>
                                Target Date: {dayjs(rel.targetDate).format('MMM D, YYYY')}
                              </span>
                            )}
                          </div>
                          {rel.status !== 'released' && (
                            <Button
                              type="primary"
                              size="small"
                              icon={<Send size={12} />}
                              onClick={() => setActivePublishReleaseId(rel.id)}
                            >
                              Publish
                            </Button>
                          )}
                        </div>
                      </Card>
                    ),
                  }))}
                />
              )}
            </Card>
          </Col>

          {/* Versions summary registry */}
          <Col span={9}>
            <Card title="Versions Registry" style={{ background: 'var(--tf-color-bg-surface)' }}>
              {(!versions || versions.length === 0) ? (
                <Empty description="No semantic versions registered" />
              ) : (
                <List
                  dataSource={versions}
                  renderItem={(ver) => (
                    <List.Item>
                      <List.Item.Meta
                        title={
                          <Space>
                            <strong>{ver.name}</strong>
                            <Badge status={ver.status === 'released' ? 'success' : 'default'} text={ver.status} />
                          </Space>
                        }
                        description={ver.description || 'No description provided.'}
                      />
                    </List.Item>
                  )}
                />
              )}
            </Card>
          </Col>
        </Row>
      </div>

      {/* New Version Modal */}
      <Modal
        title="Register Semantic Version"
        open={isVersionOpen}
        onOk={handleCreateVersion}
        onCancel={() => setIsVersionOpen(false)}
        confirmLoading={createVersionMutation.isPending}
      >
        <Form form={versionForm} layout="vertical">
          <Form.Item
            name="name"
            label="Version (SemVer e.g. 1.0.0)"
            rules={[
              { required: true, message: 'Version name is required' },
              {
                pattern: /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/,
                message: 'Must follow semantic version format X.Y.Z',
              },
            ]}
          >
            <Input placeholder="e.g. 1.2.0" />
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea placeholder="Target updates, dependencies changes…" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Schedule Release Modal */}
      <Modal
        title="Schedule Project Release"
        open={isReleaseOpen}
        onOk={handleCreateRelease}
        onCancel={() => setIsReleaseOpen(false)}
        confirmLoading={createReleaseMutation.isPending}
      >
        <Form form={releaseForm} layout="vertical">
          <Form.Item
            name="name"
            label="Release Name"
            rules={[{ required: true, message: 'Release name is required' }]}
          >
            <Input placeholder="e.g. July Feature Release" />
          </Form.Item>

          <Form.Item name="versionId" label="Linked Semantic Version (Registry)">
            <Select placeholder="Select version registry" allowClear>
              {(versions ?? []).map((v) => (
                <Select.Option key={v.id} value={v.id}>
                  {v.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="description" label="Description">
            <Input.TextArea placeholder="Focus summary for this deployment release…" />
          </Form.Item>

          <Form.Item name="targetDate" label="Target Date">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Publish notes modal */}
      <Modal
        title="Publish Release & Draft Notes"
        open={!!activePublishReleaseId}
        onOk={handlePublish}
        onCancel={() => setActivePublishReleaseId(null)}
        confirmLoading={publishReleaseMutation.isPending}
        okText="Publish Version Release"
      >
        <div style={{ marginTop: 12 }}>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>Changelog notes (Markdown)</label>
          <Input.TextArea
            rows={6}
            value={releaseNotesText}
            onChange={(e) => setReleaseNotesText(e.target.value)}
            placeholder="### Added&#10;- Kanban filters customization&#10;&#10;### Fixed&#10;- Drag overlay layout alignment fixes…"
          />
        </div>
      </Modal>
    </div>
  );
}
