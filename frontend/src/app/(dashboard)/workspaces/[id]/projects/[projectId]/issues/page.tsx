'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import {
  Select,
  Input,
  Button,
  Space,
  Flex,
  Card,
  Typography,
  Tooltip,
  Row,
  Col,
  Divider,
  Tag,
  Modal,
  Dropdown,
} from 'antd';
import {
  Search,
  Grid,
  List as ListIcon,
  Columns,
  Plus,
  Trash2,
  RefreshCw,
  MoreHorizontal,
  Pencil,
} from 'lucide-react';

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
import { projectApi } from '@/services/project.service';
import { messageHelper } from '@/components/ui/messageHelper';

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

  // Status creation/edit state
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<any | null>(null);
  const [statusName, setStatusName] = useState('');
  const [statusColor, setStatusColor] = useState('#1890ff');
  const [statusCategory, setStatusCategory] = useState<'todo' | 'in_progress' | 'done' | 'blocked'>('in_progress');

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
  const isAdmin = project?.myPermissions?.includes('settings:manage');

  // Fetch issues
  const { data: issuesPage, isLoading: loadingIssues } = useIssues({
    workspaceId,
    projectId,
    search,
    priorityId,
    statusId,
    assigneeId,
    sort,
  });

  const issuesList = issuesPage?.items || [];

  // Mutations
  const createMutation = useMutation({
    mutationFn: (values: any) => issueApi.create({ ...values, projectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setCreateModalOpen(false);
      messageHelper.success('Issue created successfully');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => issueApi.delete(id)));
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
    onMutate: async (newPayload) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['issues'] });

      const queryParams = {
        workspaceId,
        projectId,
        search,
        priorityId,
        statusId,
        assigneeId,
        sort,
      };

      // Snapshot the previous state
      const previousIssues = queryClient.getQueryData(['issues', queryParams]);

      // Optimistically update the cache
      queryClient.setQueryData(
        ['issues', queryParams],
        (old: any) => {
          if (!old || !old.items) return old;
          return {
            ...old,
            items: old.items.map((item: any) =>
              item.id === newPayload.issueId ? { ...item, statusId: newPayload.statusId } : item
            ),
          };
        }
      );

      return { previousIssues, queryParams };
    },
    onError: (err, newPayload, context: any) => {
      if (context?.previousIssues) {
        queryClient.setQueryData(
          ['issues', context.queryParams],
          context.previousIssues
        );
      }
      messageHelper.error('Failed to move issue status');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });

  const updatePriorityMutation = useMutation({
    mutationFn: (payload: { issueId: string; priorityId: string }) =>
      issueApi.update(payload.issueId, { priorityId: payload.priorityId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Priority updated');
    },
  });

  const updateAssigneeMutation = useMutation({
    mutationFn: (payload: { issueId: string; assigneeId: string | null }) =>
      issueApi.update(payload.issueId, { assigneeId: payload.assigneeId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Assignee updated');
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (issueId: string) => issueApi.duplicate(issueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Issue duplicated successfully');
    },
    onError: () => {
      messageHelper.error('Failed to duplicate issue');
    },
  });

  const deleteIssueMutation = useMutation({
    mutationFn: (issueId: string) => issueApi.delete(issueId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      messageHelper.success('Issue deleted successfully');
    },
    onError: () => {
      messageHelper.error('Failed to delete issue');
    },
  });

  const getCardContextMenu = (issue: any) => {
    return {
      items: [
        {
          key: 'status',
          label: 'Change Status',
          children: statuses.map((s) => ({
            key: `status-${s.id}`,
            label: s.name,
            onClick: () => {
              updateStatusMutation.mutate({ issueId: issue.id, statusId: s.id });
            },
          })),
        },
        {
          key: 'priority',
          label: 'Change Priority',
          children: priorities.map((p) => ({
            key: `priority-${p.id}`,
            label: p.name,
            onClick: () => {
              updatePriorityMutation.mutate({ issueId: issue.id, priorityId: p.id });
            },
          })),
        },
        {
          key: 'assignee',
          label: 'Assign to',
          children: [
            {
              key: 'assignee-unassigned',
              label: 'Unassigned',
              onClick: () => {
                updateAssigneeMutation.mutate({ issueId: issue.id, assigneeId: null });
              },
            },
            ...projectMembers.map((m) => ({
              key: `assignee-${m.user.id}`,
              label: `${m.user.firstName} ${m.user.lastName}`,
              onClick: () => {
                updateAssigneeMutation.mutate({ issueId: issue.id, assigneeId: m.user.id });
              },
            })),
          ],
        },
        {
          type: 'divider' as const,
        },
        {
          key: 'duplicate',
          label: 'Duplicate Issue',
          onClick: () => {
            duplicateMutation.mutate(issue.id);
          },
        },
        {
          key: 'delete',
          label: 'Delete Issue',
          danger: true,
          onClick: () => {
            deleteIssueMutation.mutate(issue.id);
          },
        },
      ],
    };
  };

  // Status columns mutations
  const createStatusMutation = useMutation({
    mutationFn: (values: { name: string; color: string; category: 'todo' | 'in_progress' | 'done' | 'blocked' }) =>
      projectApi.createStatus(projectId, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-statuses', projectId] });
      setStatusModalOpen(false);
      setStatusName('');
      setStatusColor('#1890ff');
      setStatusCategory('in_progress');
      messageHelper.success('Status column created');
    },
    onError: () => {
      messageHelper.error('Failed to create status column');
    },
  });

  const deleteStatusMutation = useMutation({
    mutationFn: (statusId: string) => projectApi.deleteStatus(projectId, statusId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-statuses', projectId] });
      messageHelper.success('Status column deleted');
    },
    onError: () => {
      messageHelper.error('Failed to delete status column. Make sure it contains no issues.');
    },
  });

  const updateStatusConfigMutation = useMutation({
    mutationFn: (payload: { statusId: string; values: { name: string; color: string; category: 'todo' | 'in_progress' | 'done' | 'blocked' } }) =>
      projectApi.updateStatus(projectId, payload.statusId, payload.values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-statuses', projectId] });
      setEditingStatus(null);
      setStatusModalOpen(false);
      setStatusName('');
      setStatusColor('#1890ff');
      setStatusCategory('in_progress');
      messageHelper.success('Status column updated');
    },
    onError: () => {
      messageHelper.error('Failed to update status column');
    },
  });

  const handleSaveStatus = () => {
    if (!statusName.trim()) {
      messageHelper.error('Status name is required');
      return;
    }
    const values = {
      name: statusName.trim(),
      color: statusColor,
      category: statusCategory,
    };
    if (editingStatus) {
      updateStatusConfigMutation.mutate({ statusId: editingStatus.id, values });
    } else {
      createStatusMutation.mutate(values);
    }
  };

  if (loadingProject || loadingStatuses || loadingPriorities || loadingLabels || loadingMembers || loadingIssues) {
    return <Loader fullScreen description="Loading project workflow board…" />;
  }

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
                const columnIssues = issuesList.filter((i: any) => i.statusId === status.id);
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
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.currentTarget.style.background = 'var(--tf-bg-hover, #f0f0f0)';
                      }}
                      onDragLeave={(e) => {
                        e.currentTarget.style.background = 'var(--tf-bg-component-dark, #fafafa)';
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.currentTarget.style.background = 'var(--tf-bg-component-dark, #fafafa)';
                        const issueId = e.dataTransfer.getData('text/plain');
                        if (issueId) {
                          handleMoveStatus(issueId, status.id);
                        }
                      }}
                      style={{
                        background: 'var(--tf-bg-component-dark, #fafafa)',
                        borderRadius: 8,
                        padding: 12,
                        height: '100%',
                        border: '1px solid var(--tf-border-color, #e8e8e8)',
                        transition: 'background-color 0.2s',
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
                        <Flex align="center" gap={4}>
                          <Tag color="default" style={{ margin: 0, borderRadius: 12 }}>
                            {columnIssues.length}
                          </Tag>
                          {isAdmin && (
                            <Dropdown
                              menu={{
                                items: [
                                  {
                                    key: 'edit',
                                    label: 'Edit Column',
                                    icon: <Pencil size={12} />,
                                    onClick: () => {
                                      setEditingStatus(status);
                                      setStatusName(status.name);
                                      setStatusColor(status.color);
                                      setStatusCategory(status.category || 'in_progress');
                                      setStatusModalOpen(true);
                                    },
                                  },
                                  {
                                    key: 'delete',
                                    danger: true,
                                    label: 'Delete Column',
                                    icon: <Trash2 size={12} />,
                                    disabled: columnIssues.length > 0,
                                    onClick: () => {
                                      deleteStatusMutation.mutate(status.id);
                                    },
                                  },
                                ],
                              }}
                              trigger={['click']}
                            >
                              <Button
                                type="text"
                                size="small"
                                icon={<MoreHorizontal size={14} />}
                                style={{ padding: 0, width: 20, height: 20 }}
                              />
                            </Dropdown>
                          )}
                        </Flex>
                      </Flex>

                      {/* Column Cards */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {columnIssues.map((issue: any) => (
                          <Dropdown
                            key={issue.id}
                            menu={getCardContextMenu(issue)}
                            trigger={['contextMenu']}
                          >
                            <div
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', issue.id);
                              }}
                              style={{ cursor: 'grab' }}
                            >
                              <IssueCard
                                issue={issue}
                                statuses={statuses}
                                priorities={priorities}
                                labels={labels}
                                members={projectMembers}
                                onClick={() => setSelectedIssueId(issue.id)}
                              />
                            </div>
                          </Dropdown>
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

              {/* Dotted Admin Add Column Option */}
              {isAdmin && (
                <Col
                  style={{
                    width: 260,
                    flexShrink: 0,
                    minHeight: 500,
                  }}
                >
                  <Button
                    type="dashed"
                    onClick={() => {
                      setEditingStatus(null);
                      setStatusName('');
                      setStatusColor('#1890ff');
                      setStatusCategory('in_progress');
                      setStatusModalOpen(true);
                    }}
                    icon={<Plus size={14} />}
                    style={{
                      width: '100%',
                      height: '100%',
                      minHeight: 300,
                      borderRadius: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      background: 'var(--tf-bg-component-dark, #fafafa)',
                      border: '1px dashed var(--tf-border-color, #d9d9d9)',
                      color: 'var(--tf-text-secondary, #8c8c8c)',
                    }}
                  >
                    Add Column
                  </Button>
                </Col>
              )}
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

      {/* Create / Edit Status Modal */}
      <Modal
        title={editingStatus ? 'Edit Status Column' : 'Add Status Column'}
        open={statusModalOpen}
        onOk={handleSaveStatus}
        onCancel={() => {
          setStatusModalOpen(false);
          setEditingStatus(null);
          setStatusName('');
          setStatusColor('#1890ff');
          setStatusCategory('in_progress');
        }}
        confirmLoading={createStatusMutation.isPending || updateStatusConfigMutation.isPending}
      >
        <Flex vertical gap={12} style={{ marginTop: 12 }}>
          <div>
            <Typography.Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
              Status Name
            </Typography.Text>
            <Input
              placeholder="e.g. Code Review"
              value={statusName}
              onChange={(e) => setStatusName(e.target.value)}
            />
          </div>

          <div>
            <Typography.Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
              Category
            </Typography.Text>
            <Select
              value={statusCategory}
              onChange={(val: any) => setStatusCategory(val)}
              style={{ width: '100%' }}
              options={[
                { value: 'todo', label: 'To Do' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'done', label: 'Done' },
                { value: 'blocked', label: 'Blocked' },
              ]}
            />
          </div>

          <div>
            <Typography.Text strong style={{ fontSize: 13, display: 'block', marginBottom: 4 }}>
              Color
            </Typography.Text>
            <Flex gap={8} align="center">
              <Input
                type="color"
                value={statusColor}
                onChange={(e) => setStatusColor(e.target.value)}
                style={{ width: 50, padding: 0, height: 32, border: 'none', cursor: 'pointer' }}
              />
              <Input
                placeholder="#1890ff"
                value={statusColor}
                onChange={(e) => setStatusColor(e.target.value)}
                style={{ flex: 1 }}
              />
            </Flex>
          </div>
        </Flex>
      </Modal>
    </div>
  );
}

// Inline keyboard hook interface
function useKeyboardShortcuts(handlers: { onCreate: () => void; onEscape: () => void }) {
  useState(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore when typing inside input / editor fields
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        handlers.onCreate();
      }
      if (e.key === 'Escape') {
        handlers.onEscape();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });
}
