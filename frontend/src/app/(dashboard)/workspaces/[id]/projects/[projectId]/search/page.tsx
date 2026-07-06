'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Input, Table, Space, Checkbox, Badge, Select, Drawer, Form, Modal, message, Row, Col, Alert, Empty } from 'antd';
import { Search, Save, Trash2, Filter, Layers, CheckSquare, Sparkles, RefreshCw, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { searchApi } from '@/services/search.service';
import { projectApi } from '@/services/project.service';
import { sprintApi } from '@/services/sprint.service';

export default function AdvancedSearchPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIssueIds, setSelectedIssueIds] = useState<string[]>([]);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [saveForm] = Form.useForm();

  // Bulk actions state
  const [bulkAction, setBulkAction] = useState<string | null>(null);
  const [bulkValue, setBulkValue] = useState<any>(null);

  // 1. Fetch search results (issues)
  const { data: searchResults, isLoading: isSearchLoading, refetch } = useQuery({
    queryKey: ['advanced-issues-search', projectId, searchQuery],
    queryFn: () => searchApi.searchIssues(projectId, searchQuery),
    enabled: !!projectId,
  });

  // 2. Fetch project metadata (statuses, priorities, labels) for dropdowns
  const { data: statuses } = useQuery({
    queryKey: ['project-statuses', projectId],
    queryFn: () => projectApi.listStatuses(projectId),
    enabled: !!projectId,
  });

  const { data: priorities } = useQuery({
    queryKey: ['project-priorities', projectId],
    queryFn: () => projectApi.listPriorities(projectId),
    enabled: !!projectId,
  });

  const { data: labels } = useQuery({
    queryKey: ['project-labels', projectId],
    queryFn: () => projectApi.listLabels(projectId),
    enabled: !!projectId,
  });

  const { data: sprints } = useQuery({
    queryKey: ['project-sprints', projectId],
    queryFn: () => sprintApi.list(projectId),
    enabled: !!projectId,
  });

  // 3. Fetch Saved Views
  const { data: savedViews, isLoading: isSavedLoading } = useQuery({
    queryKey: ['saved-views', workspaceId],
    queryFn: () => searchApi.listSavedSearches(workspaceId),
    enabled: !!workspaceId,
  });

  // Saved query mutations
  const createSavedSearchMutation = useMutation({
    mutationFn: searchApi.createSavedSearch,
    onSuccess: () => {
      message.success('Custom search view saved');
      setIsSaveOpen(false);
      saveForm.resetFields();
      queryClient.invalidateQueries({ queryKey: ['saved-views', workspaceId] });
    },
  });

  const deleteSavedSearchMutation = useMutation({
    mutationFn: searchApi.deleteSavedSearch,
    onSuccess: () => {
      message.success('Saved view deleted');
      queryClient.invalidateQueries({ queryKey: ['saved-views', workspaceId] });
    },
  });

  // Bulk operation mutation
  const bulkMutation = useMutation({
    mutationFn: searchApi.bulkUpdate,
    onSuccess: () => {
      message.success('Bulk issues update completed successfully');
      setSelectedIssueIds([]);
      setBulkAction(null);
      setBulkValue(null);
      queryClient.invalidateQueries({ queryKey: ['advanced-issues-search', projectId] });
    },
    onError: () => message.error('Failed to perform bulk update'),
  });

  const handleSaveSearch = async () => {
    const values = await saveForm.validateFields();
    createSavedSearchMutation.mutate({
      workspaceId,
      projectId,
      name: values.name,
      queryText: searchQuery,
      isPublic: values.isPublic ?? false,
      type: 'issue',
    });
  };

  const handleBulkUpdate = () => {
    if (!bulkAction) return;
    bulkMutation.mutate({
      issueIds: selectedIssueIds,
      action: bulkAction,
      value: bulkValue,
    });
  };

  const columns = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
    },
    {
      title: 'Status',
      dataIndex: 'statusId',
      key: 'status',
      render: (status: any) =>
        status ? <Badge color={status.color} text={status.name} /> : '-',
    },
    {
      title: 'Priority',
      dataIndex: 'priorityId',
      key: 'priority',
      render: (priority: any) =>
        priority ? <Badge color={priority.color} text={priority.name} /> : '-',
    },
    {
      title: 'Assignee',
      dataIndex: 'assigneeId',
      key: 'assignee',
      render: (user: any) =>
        user ? `${user.firstName} ${user.lastName}` : <span style={{ color: 'var(--tf-color-text-tertiary)' }}>Unassigned</span>,
    },
  ];

  const rowSelection = {
    selectedRowKeys: selectedIssueIds,
    onChange: (keys: React.Key[]) => {
      setSelectedIssueIds(keys.map((k) => k.toString()));
    },
  };

  return (
    <div>
      <PageHeader
        title="Search Engine & Smart Views"
        subtitle="Search utilizing search expressions syntax, save custom query dashboards, and perform bulk operations."
        breadcrumb={{
          items: [
            { title: 'Workspaces', href: `/workspaces` },
            { title: 'Workspace', href: `/workspaces/${workspaceId}` },
            { title: 'Project', href: `/workspaces/${workspaceId}/projects/${projectId}` },
            { title: 'Advanced Search' },
          ],
        }}
        extra={
          <Space>
            <Button icon={<RefreshCw size={14} />} onClick={() => refetch()}>
              Refresh
            </Button>
            <Button icon={<Save size={14} />} onClick={() => setIsSaveOpen(true)}>
              Save View
            </Button>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px', display: 'grid', gridTemplateColumns: '300px 1fr', gap: 24 }}>
        {/* Left Saved searches list panel */}
        <div>
          <Card title="Saved Custom Views" style={{ background: 'var(--tf-color-bg-surface)' }}>
            {(!savedViews || savedViews.length === 0) ? (
              <Empty description="No saved views" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {savedViews.map((view) => (
                  <Card key={view.id || view._id} size="small" type="inner" bodyStyle={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{ cursor: 'pointer', fontWeight: 600 }}
                        onClick={() => setSearchQuery(view.queryText)}
                      >
                        {view.name}
                      </span>
                      <Button
                        type="text"
                        size="small"
                        icon={<Trash2 size={12} color="#ef4444" />}
                        onClick={() => deleteSavedSearchMutation.mutate(view.id || view._id || '')}
                      />
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Search panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Visual Query Builder */}
          <Card title="Query Filters Expression" style={{ background: 'var(--tf-color-bg-surface)' }}>
            <Input.Search
              placeholder='e.g., status = "Done" AND priority = High AND assignee = Me'
              enterButton={<Search size={14} />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onSearch={() => refetch()}
              style={{ width: '100%', marginBottom: 12 }}
            />
            <Alert
              message={
                <div>
                  <strong>Syntax Help:</strong> Matches fields using keys: <code>status</code>, <code>priority</code>, <code>assignee</code>, <code>label</code>, <code>sprint</code>. Use operators <code>=</code>, <code>&gt;</code>, <code>&lt;</code>, and joiners like <code>AND</code>. Order result using <code>order by updated desc</code>.
                </div>
              }
              type="info"
              showIcon
            />
          </Card>

          {/* Bulk operation footer drawer if issues are selected */}
          {selectedIssueIds.length > 0 && (
            <Card style={{ background: 'var(--tf-color-bg-surface)', borderColor: '#eab308', borderWidth: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space>
                  <CheckSquare size={16} color="#eab308" />
                  <strong>{selectedIssueIds.length} Issues Selected</strong>
                </Space>
                <Space>
                  <Select
                    placeholder="Choose Action"
                    style={{ width: 140 }}
                    onChange={(val) => {
                      setBulkAction(val);
                      setBulkValue(null);
                    }}
                  >
                    <Select.Option value="status">Change Status</Select.Option>
                    <Select.Option value="priority">Change Priority</Select.Option>
                    <Select.Option value="sprint">Move to Sprint</Select.Option>
                    <Select.Option value="archive">Archive Issues</Select.Option>
                    <Select.Option value="delete">Delete Issues</Select.Option>
                  </Select>

                  {/* Render value select based on action */}
                  {bulkAction === 'status' && (
                    <Select placeholder="Select Status" style={{ width: 140 }} onChange={setBulkValue}>
                      {(statuses ?? []).map((s) => (
                        <Select.Option key={s.id} value={s.id}>
                          {s.name}
                        </Select.Option>
                      ))}
                    </Select>
                  )}

                  {bulkAction === 'priority' && (
                    <Select placeholder="Select Priority" style={{ width: 140 }} onChange={setBulkValue}>
                      {(priorities ?? []).map((p) => (
                        <Select.Option key={p.id} value={p.id}>
                          {p.name}
                        </Select.Option>
                      ))}
                    </Select>
                  )}

                  {bulkAction === 'sprint' && (
                    <Select placeholder="Select Sprint" style={{ width: 140 }} onChange={setBulkValue}>
                      {(sprints ?? []).map((s) => (
                        <Select.Option key={s.id} value={s.id}>
                          {s.name}
                        </Select.Option>
                      ))}
                    </Select>
                  )}

                  {bulkAction === 'archive' && (
                    <Select placeholder="Archive option" style={{ width: 140 }} onChange={setBulkValue}>
                      <Select.Option value={true}>Archive</Select.Option>
                      <Select.Option value={false}>Restore</Select.Option>
                    </Select>
                  )}

                  <Button type="primary" onClick={handleBulkUpdate} loading={bulkMutation.isPending}>
                    Apply Changes
                  </Button>
                </Space>
              </div>
            </Card>
          )}

          {/* Results list */}
          <Card title="Query Search Results" style={{ background: 'var(--tf-color-bg-surface)' }}>
            {isSearchLoading ? (
              <Loader />
            ) : (
              <Table
                rowSelection={rowSelection}
                dataSource={(searchResults ?? []).map((i) => ({ ...i, key: i.id || i._id }))}
                columns={columns}
                pagination={{ pageSize: 15 }}
              />
            )}
          </Card>
        </div>
      </div>

      {/* Save search view modal */}
      <Modal
        title="Save Custom View Query"
        open={isSaveOpen}
        onOk={handleSaveSearch}
        onCancel={() => setIsSaveOpen(false)}
        confirmLoading={createSavedSearchMutation.isPending}
      >
        <Form form={saveForm} layout="vertical">
          <Form.Item name="name" label="View Name" rules={[{ required: true, message: 'Name is required' }]}>
            <Input placeholder="e.g. Completed Sprints Backlog" />
          </Form.Item>

          <Form.Item name="isPublic" valuePropName="checked" label="Share publicly with workspace members?">
            <Checkbox>Shared View</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
