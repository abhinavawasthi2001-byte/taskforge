'use client';

import { Table, Typography, Space, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';

import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { IssueStatusBadge } from '@/components/issue/IssueStatusBadge';
import { IssuePriorityBadge } from '@/components/issue/IssuePriorityBadge';
import { AssigneeAvatar } from '@/components/issue/AssigneeAvatar';
import type { Issue } from '@/types/issue.types';
import type { ProjectStatusItem, ProjectPriority, ProjectMember } from '@/types/project.types';

interface IssueTableProps {
  issues: Issue[];
  statuses?: ProjectStatusItem[];
  priorities?: ProjectPriority[];
  members?: ProjectMember[];
  selectedRowKeys: string[];
  onSelectionChange: (selectedKeys: string[]) => void;
  onRowClick: (issue: Issue) => void;
  loading?: boolean;
}

export function IssueTable({
  issues,
  statuses = [],
  priorities = [],
  members = [],
  selectedRowKeys,
  onSelectionChange,
  onRowClick,
  loading = false,
}: IssueTableProps) {
  const columns: ColumnsType<Issue> = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      width: 110,
      render: (key: string, record: Issue) => (
        <Space size={6}>
          <IssueTypeBadge type={record.issueType} />
          <Typography.Text strong style={{ fontSize: 13 }}>
            {key}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (title: string) => (
        <Typography.Text strong style={{ color: 'var(--tf-text-title, #1f1f1f)' }}>
          {title}
        </Typography.Text>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'statusId',
      key: 'status',
      width: 140,
      render: (statusId: string) => {
        const s = statuses.find((x) => x.id === statusId);
        return s ? <IssueStatusBadge status={s} /> : null;
      },
    },
    {
      title: 'Priority',
      dataIndex: 'priorityId',
      key: 'priority',
      width: 130,
      render: (priorityId: string) => {
        const p = priorities.find((x) => x.id === priorityId);
        return p ? <IssuePriorityBadge priority={p} /> : null;
      },
    },
    {
      title: 'Points',
      dataIndex: 'storyPoints',
      key: 'points',
      width: 80,
      render: (points: number | null) => (points !== null ? points : '-'),
    },
    {
      title: 'Sprint',
      dataIndex: 'sprintId',
      key: 'sprint',
      width: 100,
      render: (sprintId: string | null) => {
        if (sprintId === '607f1f77bcf86cd799439011') return 'Sprint 1';
        if (sprintId === '607f1f77bcf86cd799439012') return 'Sprint 2';
        if (sprintId === '607f1f77bcf86cd799439013') return 'Sprint 3';
        return '-';
      },
    },
    {
      title: 'Assignee',
      dataIndex: 'assigneeId',
      key: 'assignee',
      width: 100,
      render: (assigneeId: string | null) => {
        const m = members.find((x) => x.user.id === assigneeId);
        return <AssigneeAvatar user={m?.user || null} />;
      },
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'created',
      width: 120,
      render: (created: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {new Date(created).toLocaleDateString()}
        </Typography.Text>
      ),
    },
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => {
      onSelectionChange(keys as string[]);
    },
  };

  return (
    <Table
      rowSelection={rowSelection}
      columns={columns}
      dataSource={issues.map((i) => ({ ...i, key: i.id }))}
      loading={loading}
      pagination={false}
      onRow={(record) => ({
        onClick: (event) => {
          // If clicked the checkbox or bulk-select, don't trigger rowClick
          const target = event.target as HTMLElement;
          if (
            target.closest('.ant-table-selection-column') ||
            target.closest('.ant-checkbox-wrapper') ||
            target.closest('.ant-checkbox')
          ) {
            return;
          }
          onRowClick(record);
        },
      })}
      style={{
        background: 'var(--tf-bg-component, #fff)',
        borderRadius: 8,
        overflow: 'hidden',
        border: '1px solid var(--tf-border-color, #f0f0f0)',
      }}
    />
  );
}
