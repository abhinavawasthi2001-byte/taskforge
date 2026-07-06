'use client';

import React from 'react';
import { Table, Button, Tag, Avatar, Space, Tooltip } from 'antd';
import { ArrowUp, ArrowDown, Minus, ChevronUp, ChevronDown, Plus } from 'lucide-react';
import type { PopulatedIssue } from '@/types/board.types';

interface BacklogListProps {
  issues: PopulatedIssue[];
  loading?: boolean;
  onIssueClick: (issue: PopulatedIssue) => void;
  onMoveToBoard: (issueId: string) => void;
}

function getPriorityIcon(priority: { name: string; color: string } | string) {
  const name = typeof priority === 'string' ? '' : priority.name?.toLowerCase() ?? '';
  const color = typeof priority === 'string' ? '#64748b' : priority.color;
  if (name.includes('critical') || name.includes('urgent')) return <ChevronUp size={14} style={{ color }} />;
  if (name.includes('high')) return <ArrowUp size={14} style={{ color }} />;
  if (name.includes('medium')) return <Minus size={14} style={{ color }} />;
  if (name.includes('low')) return <ArrowDown size={14} style={{ color }} />;
  return <ChevronDown size={14} style={{ color: '#94a3b8' }} />;
}

export default function BacklogList({
  issues,
  loading = false,
  onIssueClick,
  onMoveToBoard,
}: BacklogListProps) {
  const columns = [
    {
      title: 'Key',
      dataIndex: 'key',
      key: 'key',
      width: 100,
      render: (text: string, record: PopulatedIssue) => (
        <span
          onClick={() => onIssueClick(record)}
          style={{
            cursor: 'pointer',
            fontWeight: 600,
            color: 'var(--tf-color-primary)',
          }}
        >
          {text}
        </span>
      ),
    },
    {
      title: 'Title',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: PopulatedIssue) => (
        <span
          onClick={() => onIssueClick(record)}
          style={{ cursor: 'pointer', color: 'var(--tf-color-text-primary)' }}
        >
          {text}
        </span>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'issueType',
      key: 'issueType',
      width: 110,
      render: (type: string) => (
        <Tag style={{ textTransform: 'capitalize', borderRadius: 4 }}>{type}</Tag>
      ),
    },
    {
      title: 'Priority',
      dataIndex: 'priorityId',
      key: 'priority',
      width: 120,
      render: (priority: any) =>
        priority && typeof priority === 'object' ? (
          <Space size={4}>
            {getPriorityIcon(priority)}
            <span style={{ fontSize: 12, color: 'var(--tf-color-text-secondary)' }}>{priority.name}</span>
          </Space>
        ) : (
          '-'
        ),
    },
    {
      title: 'Assignee',
      dataIndex: 'assigneeId',
      key: 'assignee',
      width: 150,
      render: (assignee: any) =>
        assignee ? (
          <Space size={6}>
            <Avatar size={20} src={assignee.avatarUrl} style={{ background: '#6366f1' }}>
              {assignee.firstName?.[0] ?? 'U'}
            </Avatar>
            <span style={{ fontSize: 13, color: 'var(--tf-color-text-secondary)' }}>
              {assignee.firstName} {assignee.lastName}
            </span>
          </Space>
        ) : (
          <span style={{ color: 'var(--tf-color-text-tertiary)', fontSize: 12 }}>Unassigned</span>
        ),
    },
    {
      title: 'Story Points',
      dataIndex: 'storyPoints',
      key: 'storyPoints',
      width: 110,
      render: (pts: number | null) => (pts !== null ? pts : '-'),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_: any, record: PopulatedIssue) => (
        <Button
          size="small"
          type="primary"
          icon={<Plus size={12} />}
          onClick={() => onMoveToBoard(record._id ?? (record as any).id)}
        >
          Add to Board
        </Button>
      ),
    },
  ];

  return (
    <Table
      loading={loading}
      dataSource={issues.map((i) => ({ ...i, key: i._id }))}
      columns={columns}
      pagination={{ pageSize: 15, showSizeChanger: true }}
      className="tf-backlog-table"
      locale={{ emptyText: 'No issues in backlog' }}
    />
  );
}
