'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { Select, Input, Button, Space, Flex, Card, Typography, Tooltip, Row, Col, Divider, Progress, Tag } from 'antd';
import { Search, Grid, List as ListIcon, Columns, Plus, Trash2, ArrowUpDown, Filter, RefreshCw } from 'lucide-react';

import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { useIssues } from '@/hooks/useIssues';
import { useProject } from '@/hooks/useProject';
import { useProjectStatuses } from '@/hooks/useProjectStatuses';
import { useProjectPriorities } from '@/hooks/useProjectPriorities';
import { useProjectLabels } from '@/hooks/useProjectLabels';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useMe } from '@/hooks/useMe';
import { IssueCard } from '@/components/issue/IssueCard';
import { IssueRow } from '@/components/issue/IssueRow';
import { IssueTable } from '@/components/issue/IssueTable';
import { IssueDrawer } from '@/components/issue/IssueDrawer';
import { IssueModal } from '@/components/issue/IssueModal';
import { issueApi, type ListIssuesParams } from '@/services/issue.service';
import { messageHelper } from '@/components/ui/messageHelper';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

export default function ProjectIssuesPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const queryClient = useQueryClient();

  // View toggles: board (Kanban columns), list (linear rows), table (Ant Design table)
  const [viewType, setViewType] = useState<'board' | 'list' | 'table'>('board');
  const [search, setSearch] = useState('');
  const [priorityId, setPriorityId] = useState<string | undefined>(undefined);
  const [statusId, setStatusId] = useState<string | undefined>(undefined);
  const [assigneeId, setAssigneeId] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<ListIssuesParams['sort']>('created');
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);

  // Modals/Drawer
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Register command hotkeys
  useKeyboardShortcuts({
    onCreate: () => setCreateModalOpen(true),
    onEscape: () => {
      setCreateModalOpen(false);
      setSelectedIssueId(null);
    },
  });

  // Queries
  const { data: user } = useMe();
  const { data: project, isLoading: loadingProject } = useProject(projectId);
  const { data: statuses = [], isLoading: loadingStatuses } = useProjectStatuses(projectId);
  const { data: priorities = [], isLoading: loadingPriorities } = useProjectPriorities(projectId);
  const { data: labels = [], isLoading: loadingLabels } = useProjectLabels(projectId);
  const { data: membersPage, isLoading: loadingMembers } = useProjectMembers(projectId, { limit: 100 });

  const projectMembers = membersPage?.items || [];

  // Fetch issues
  const { data: issuesPage, isLoading: loadingIssues } = useIssues({
    workspaceId,
    projectId,
    priorityId,
    statusId,
    assigneeId,
    sort,
    search: search || undefined,
  });

  const issuesList = issuesPage?.items || [];

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: any) =>
      issueApi.create({
        ...values,
        workspaceId,
        projectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setCreateModalOpen(false);
      messageHelper.success('Issue created');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (keys: string[]) => {
      await Promise.all(keys.map((k) => issueApi.delete(k)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setSelectedRowKeys([]);
      messageHelper.success('Selected issues deleted');
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { issueId: string; statusId: string }) =>
      issueApi.update(payload.issueId, { statusId: payload.statusId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  if (loadingProject || loadingStatuses || loadingPriorities || loadingLabels || loadingMembers || loadingIssues) {
    return <Loader fullScreen description="Loading project workflow board…" />;
  }

  // Handle status shift (mock board drag & drop update)
  const handleMoveStatus = (issueId: string, newStatusId: string) => {
    updateStatusMutation.mutate({ issueId, statusId: newStatusId });
  };

  return (
    <div>
      <PageHeader
        title={`${project?.name} Workflow Board`}
        subtitle="Manage tasks, stories, and bugs for this project backlog"
        extra={
          <Space>
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateModalOpen(true)}>
              New Issue
            </Button>
            <Divider type="vertical" />
            <Tooltip title="Kanban Board">
              <Button
                type={viewType === 'board' ? 'primary' : 'default'}
                icon={<Columns size={14} />}
                onClick={() => setViewType('board')}
              />
            </Tooltip>
            <Tooltip title="List View">
              <Button
                type={viewType === 'list' ? 'primary' : 'default'}
                icon={<ListIcon size={14} />}
                onClick={() => setViewType('list')}
              />
            </Tooltip>
            <Tooltip title="Table View">
              <Button
                type={viewType === 'table' ? 'primary' : 'default'}
                icon={<Grid size={14} />}
                onClick={() => setViewType('table')}
              />
            </Tooltip>
          </Space>
        }
      />

      {/* Filters bar */}
      <Card style={{ marginBottom: 16 }} bodyStyle={{ padding: 12 }}>
        <Row gutter={[12, 12]} align="middle">
          <Col xs={24} md={6}>
            <Input
              placeholder="Search by title or description…"
              prefix={<Search size={14} style={{ color: '#bfbfbf' }} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
            />
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Assignee"
              style={{ width: '100%' }}
              value={assigneeId}
              onChange={setAssigneeId}
              allowClear
              options={[
                { value: user?.id, label: 'Assigned to Me' },
                ...projectMembers.map((m) => ({
                  value: m.user.id,
                  label: `${m.user.firstName} ${m.user.lastName}`,
                })),
              ]}
            />
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Priority"
              style={{ width: '100%' }}
              value={priorityId}
              onChange={setPriorityId}
              allowClear
              options={priorities.map((p) => ({ value: p.id, label: p.name }))}
            />
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Workflow Status"
              style={{ width: '100%' }}
              value={statusId}
              onChange={setStatusId}
              allowClear
              options={statuses.map((s) => ({ value: s.id, label: s.name }))}
            />
          </Col>

          <Col xs={12} sm={6} md={6} style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
            <Button
              type="text"
              icon={<RefreshCw size={14} />}
              onClick={() => {
                setAssigneeId(undefined);
                setPriorityId(undefined);
                setStatusId(undefined);
                setSearch('');
                setSelectedRowKeys([]);
              }}
            >
              Clear Filters
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Bulk actions */}
      {selectedRowKeys.length > 0 && (
        <Card
          style={{ marginBottom: 16, border: '1px solid #ffe58f', background: '#fffbe6' }}
          bodyStyle={{ padding: 8 }}
        >
          <Flex align="center" justify="space-between">
            <Typography.Text strong>{selectedRowKeys.length} issues selected</Typography.Text>
            <Space>
              <Button
                danger
                type="primary"
                icon={<Trash2 size={13} />}
                onClick={() => bulkDeleteMutation.mutate(selectedRowKeys)}
              >
                Delete Selected
              </Button>
              <Button onClick={() => setSelectedRowKeys([])}>Cancel</Button>
            </Space>
          </Flex>
        </Card>
      )}

      {/* Main Representation Area */}
      {issuesList.length > 0 || viewType === 'board' ? (
        <div>
          {/* Kanban Board View */}
          {viewType === 'board' && (
            <Row gutter={12} style={{ overflowX: 'auto', flexWrap: 'nowrap', paddingBottom: 12 }}>
              {statuses.map((status) => {
                const columnIssues = issuesList.filter((i) => i.statusId === status.id);
                return (
                  <Col
                    key={status.id}
                    style={{
                      width: 300,
                      flexShrink: 0,
                      minHeight: 500,
                    }}
                  >
                    <div
                      style={{
                        background: 'var(--tf-bg-component-dark, #fafafa)',
                        borderRadius: 8,
                        padding: 12,
                        height: '100%',
                        border: '1px solid var(--tf-border-color, #e8e8e8)',
                      }}
                    >
                      {/* Column Header */}
                      <Flex align="center" justify="space-between" style={{ marginBottom: 12 }}>
                        <Space>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              backgroundColor: status.color,
                            }}
                          />
                          <Typography.Text strong style={{ fontSize: 13 }}>
                            {status.name}
                          </Typography.Text>
                        </Space>
                        <Tag color="default" style={{ margin: 0, borderRadius: 12 }}>
                          {columnIssues.length}
                        </Tag>
                      </Flex>

                      {/* Column Cards */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {columnIssues.map((issue) => (
                          <IssueCard
                            key={issue.id}
                            issue={issue}
                            statuses={statuses}
                            priorities={priorities}
                            labels={labels}
                            members={projectMembers}
                            onClick={() => setSelectedIssueId(issue.id)}
                          />
                        ))}
                        {columnIssues.length === 0 && (
                          <div
                            style={{
                              padding: 24,
                              textAlign: 'center',
                              border: '1px dashed #d9d9d9',
                              borderRadius: 8,
                              color: '#bfbfbf',
                              fontSize: 12,
                            }}
                          >
                            No issues
                          </div>
                        )}
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          )}

          {/* List View */}
          {viewType === 'list' && (
            <Card bodyStyle={{ padding: 0 }}>
              {issuesList.map((i) => (
                <IssueRow
                  key={i.id}
                  issue={i}
                  statuses={statuses}
                  priorities={priorities}
                  members={projectMembers}
                  onClick={() => setSelectedIssueId(i.id)}
                />
              ))}
            </Card>
          )}

          {/* Table View */}
          {viewType === 'table' && (
            <IssueTable
              issues={issuesList}
              statuses={statuses}
              priorities={priorities}
              members={projectMembers}
              selectedRowKeys={selectedRowKeys}
              onSelectionChange={setSelectedRowKeys}
              onRowClick={(record) => setSelectedIssueId(record.id)}
            />
          )}
        </div>
      ) : (
        <Card style={{ textAlign: 'center', padding: '40px 0' }}>
          <Typography.Title level={4}>No issues found</Typography.Title>
          <Typography.Paragraph type="secondary">
            Get started by creating a new issue for this project.
          </Typography.Paragraph>
          <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateModalOpen(true)}>
            New Issue
          </Button>
        </Card>
      )}

      {/* Creation Modal */}
      <IssueModal
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        mode="create"
        onSubmitCreate={(values) => createMutation.mutate(values)}
        loading={createMutation.isPending}
        currentUserId={user?.id || ''}
        currentUserUsername={user?.username || ''}
        statuses={statuses}
        priorities={priorities}
        labels={labels}
        members={projectMembers}
        projectIssues={issuesList}
      />

      {/* Details Drawer */}
      <IssueDrawer
        issueId={selectedIssueId}
        open={!!selectedIssueId}
        onClose={() => {
          setSelectedIssueId(null);
          queryClient.invalidateQueries({ queryKey: ['issues'] });
        }}
        currentUserId={user?.id || ''}
        currentUserUsername={user?.username || ''}
        statuses={statuses}
        priorities={priorities}
        labels={labels}
        members={projectMembers}
        projectIssues={issuesList}
      />
    </div>
  );
}
