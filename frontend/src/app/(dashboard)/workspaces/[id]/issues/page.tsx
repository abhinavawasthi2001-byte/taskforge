'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { Select, Input, Button, Space, Flex, Card, Typography, Tooltip, Row, Col, Divider, Dropdown, Menu } from 'antd';
import { Search, Grid, List as ListIcon, Trash2, ArrowUpDown, Filter, ChevronDown, CheckSquare, RefreshCw } from 'lucide-react';

import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { useIssues } from '@/hooks/useIssues';
import { useProjects } from '@/hooks/useProjects';
import { useMe } from '@/hooks/useMe';
import { useWorkspaceMembers } from '@/hooks/useWorkspaceMembers';
import { IssueCard } from '@/components/issue/IssueCard';
import { IssueRow } from '@/components/issue/IssueRow';
import { IssueTable } from '@/components/issue/IssueTable';
import { IssueDrawer } from '@/components/issue/IssueDrawer';
import { issueApi, type ListIssuesParams } from '@/services/issue.service';
import { messageHelper } from '@/components/ui/messageHelper';

export default function WorkspaceIssuesPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  // Filter and view states
  const [viewType, setViewType] = useState<'list' | 'card' | 'table'>('table');
  const [search, setSearch] = useState('');
  const [projectId, setProjectId] = useState<string | undefined>(undefined);
  const [priorityId, setPriorityId] = useState<string | undefined>(undefined);
  const [statusId, setStatusId] = useState<string | undefined>(undefined);
  const [assigneeId, setAssigneeId] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<ListIssuesParams['sort']>('created');
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([]);
  
  // Drawer state
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  // Queries
  const { data: user } = useMe();
  const { data: projectsPage, isLoading: loadingProjects } = useProjects({ workspaceId });
  const { data: membersPage } = useWorkspaceMembers(workspaceId, { limit: 100 });

  const activeProjects = projectsPage?.items || [];
  const workspaceMembers = membersPage?.items || [];

  // Query issues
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

  // Parallel bulk operations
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

  const bulkStatusMutation = useMutation({
    mutationFn: async (payload: { keys: string[]; statusId: string }) => {
      await Promise.all(payload.keys.map((k) => issueApi.update(k, { statusId: payload.statusId })));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      setSelectedRowKeys([]);
      messageHelper.success('Bulk status updated');
    },
  });

  if (loadingProjects || loadingIssues) {
    return <Loader fullScreen description="Loading issues tracker…" />;
  }

  // Gather all unique statuses and priorities from loaded projects for filters
  // (Alternatively, let backend list all workspace-wide workflow stages if any)
  // For safety, let's collect all project-level priorities and statuses to form filter selections!
  const allStatuses: any[] = [];
  const allPriorities: any[] = [];
  const allLabels: any[] = [];

  return (
    <div>
      <PageHeader
        title="Workspace Issues"
        subtitle="Track and manage tasks, bugs, and epics across all projects"
        extra={
          <Space>
            <Tooltip title="Table View">
              <Button
                type={viewType === 'table' ? 'primary' : 'default'}
                icon={<Grid size={14} />}
                onClick={() => setViewType('table')}
              />
            </Tooltip>
            <Tooltip title="List View">
              <Button
                type={viewType === 'list' ? 'primary' : 'default'}
                icon={<ListIcon size={14} />}
                onClick={() => setViewType('list')}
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
              placeholder="Search issues by title or description…"
              prefix={<Search size={14} style={{ color: '#bfbfbf' }} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
            />
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Project"
              style={{ width: '100%' }}
              value={projectId}
              onChange={setProjectId}
              allowClear
              options={activeProjects.map((p) => ({ value: p.id, label: p.name }))}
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
                ...workspaceMembers.map((m) => ({
                  value: m.user.id,
                  label: `${m.user.firstName} ${m.user.lastName}`,
                })),
              ]}
            />
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Sort by"
              style={{ width: '100%' }}
              value={sort}
              onChange={setSort}
              options={[
                { value: 'created', label: 'Date Created' },
                { value: 'updated', label: 'Date Updated' },
                { value: 'due_date', label: 'Due Date' },
                { value: 'story_points', label: 'Story Points' },
              ]}
            />
          </Col>

          <Col xs={12} sm={6} md={6} style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
            <Button
              type="text"
              icon={<RefreshCw size={14} />}
              onClick={() => {
                setProjectId(undefined);
                setAssigneeId(undefined);
                setSearch('');
                setSelectedRowKeys([]);
              }}
            >
              Clear Filters
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Bulk actions bar if items are selected */}
      {selectedRowKeys.length > 0 && (
        <Card
          style={{ marginBottom: 16, border: '1px solid #ffe58f', background: '#fffbe6' }}
          bodyStyle={{ padding: 8 }}
        >
          <Flex align="center" justify="space-between">
            <Typography.Text strong>
              {selectedRowKeys.length} issues selected
            </Typography.Text>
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

      {/* Issues Display */}
      {issuesList.length > 0 ? (
        <div>
          {viewType === 'table' && (
            <IssueTable
              issues={issuesList}
              statuses={[]} // Empty or load lookup lists
              priorities={[]}
              members={workspaceMembers as any[]}
              selectedRowKeys={selectedRowKeys}
              onSelectionChange={setSelectedRowKeys}
              onRowClick={(record) => setSelectedIssueId(record.id)}
            />
          )}

          {viewType === 'list' && (
            <Card bodyStyle={{ padding: 0 }}>
              {issuesList.map((i) => (
                <IssueRow
                  key={i.id}
                  issue={i}
                  members={workspaceMembers as any[]}
                  onClick={() => setSelectedIssueId(i.id)}
                />
              ))}
            </Card>
          )}
        </div>
      ) : (
        <Card style={{ textAlign: 'center', padding: '40px 0' }}>
          <Typography.Title level={4}>No issues found</Typography.Title>
          <Typography.Paragraph type="secondary">
            No issues match your current filters. Adjust them or create a new issue.
          </Typography.Paragraph>
        </Card>
      )}

      {/* Issue Details Drawer */}
      <IssueDrawer
        issueId={selectedIssueId}
        open={!!selectedIssueId}
        onClose={() => {
          setSelectedIssueId(null);
          queryClient.invalidateQueries({ queryKey: ['issues'] });
        }}
        currentUserId={user?.id || ''}
        currentUserUsername={user?.username || ''}
        statuses={[]}
        priorities={[]}
        labels={[]}
        members={workspaceMembers as any[]}
      />
    </div>
  );
}
