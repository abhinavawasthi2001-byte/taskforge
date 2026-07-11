'use client';

import { Flex, Typography } from 'antd';
import { Eye } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/DataTable';
import { Tooltip } from '@/components/ui/Tooltip';
import { LabelBadge, PriorityBadge, StatusBadge } from '@/components/project';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { ROUTES } from '@/constants/routes.constants';
import type { IssueListItem } from '@/types/issue.types';
import type { ProjectLabel, ProjectPriority, ProjectStatusItem } from '@/types/project.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface IssueTableProps {
  items: IssueListItem[];
  workspaceId: string;
  loading?: boolean;
  statusesById: Map<string, ProjectStatusItem>;
  prioritiesById: Map<string, ProjectPriority>;
  labelsById: Map<string, ProjectLabel>;
  selectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  /** Opens the fast-preview drawer instead of navigating — the row's key/title links still go to the full page. */
  onPreview?: (issueId: string, projectId: string) => void;
}

/**
 * The spec's "Table View" — also the default; "List View"/"Compact
 * View" are the same data rendered by `IssueListRows` with fewer
 * columns rather than three parallel implementations (see
 * docs/phase-5-issues.md).
 */
export function IssueTable({
  items,
  workspaceId,
  loading,
  statusesById,
  prioritiesById,
  labelsById,
  selectedIds,
  onSelectedIdsChange,
  onPreview,
}: IssueTableProps) {
  return (
    <DataTable<IssueListItem>
      storageKey="issue-table"
      rowKey="id"
      loading={loading}
      dataSource={items}
      pagination={false}
      rowSelection={
        onSelectedIdsChange
          ? {
              selectedRowKeys: selectedIds,
              onChange: (keys) => onSelectedIdsChange(keys as string[]),
            }
          : undefined
      }
      columns={[
        ...(onPreview
          ? [
              {
                title: '',
                dataIndex: 'preview',
                width: 36,
                render: (_value: unknown, issue: IssueListItem) => (
                  <Tooltip title="Quick preview">
                    <Button
                      type="text"
                      size="small"
                      icon={<Eye size={14} />}
                      onClick={() => onPreview(issue.id, issue.projectId)}
                    />
                  </Tooltip>
                ),
              },
            ]
          : []),
        {
          title: 'Key',
          dataIndex: 'key',
          width: 100,
          render: (_value, issue) => (
            <Link href={ROUTES.issueDetail(workspaceId, issue.projectId, issue.id)}>
              <Typography.Text strong style={{ fontSize: 12.5 }}>
                {issue.key}
              </Typography.Text>
            </Link>
          ),
        },
        {
          title: 'Type',
          dataIndex: 'type',
          width: 40,
          render: (_value, issue) => <IssueTypeBadge type={issue.type} showLabel={false} />,
        },
        {
          title: 'Title',
          dataIndex: 'title',
          render: (_value, issue) => (
            <Link href={ROUTES.issueDetail(workspaceId, issue.projectId, issue.id)}>
              <Typography.Text style={{ fontSize: 13.5 }}>{issue.title}</Typography.Text>
            </Link>
          ),
        },
        {
          title: 'Status',
          dataIndex: 'statusId',
          width: 130,
          render: (statusId: string) => {
            const status = statusesById.get(statusId);
            return status ? <StatusBadge status={status} /> : null;
          },
        },
        {
          title: 'Priority',
          dataIndex: 'priorityId',
          width: 110,
          render: (priorityId: string | null) => {
            const priority = priorityId ? prioritiesById.get(priorityId) : null;
            return priority ? <PriorityBadge priority={priority} /> : <span>—</span>;
          },
        },
        {
          title: 'Labels',
          dataIndex: 'labelIds',
          width: 180,
          render: (labelIds: string[]) => (
            <Flex gap={4} wrap>
              {labelIds.map((id) => {
                const label = labelsById.get(id);
                return label ? <LabelBadge key={id} label={label} /> : null;
              })}
            </Flex>
          ),
        },
        {
          title: 'Assignee',
          dataIndex: 'assignee',
          width: 60,
          render: (_value, issue) => <UserAvatar user={issue.assignee} size={26} />,
        },
        {
          title: 'Due',
          dataIndex: 'dueDate',
          width: 100,
          render: (dueDate: string | null) =>
            dueDate ? (
              <Typography.Text
                style={{
                  fontSize: 12.5,
                  color:
                    new Date(dueDate) < new Date()
                      ? 'var(--tf-color-danger)'
                      : 'var(--tf-color-text-secondary)',
                }}
              >
                {new Date(dueDate).toLocaleDateString()}
              </Typography.Text>
            ) : (
              <span>—</span>
            ),
        },
        {
          title: 'Updated',
          dataIndex: 'updatedAt',
          width: 110,
          render: (updatedAt: string) => (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {formatRelativeTime(updatedAt)}
            </Typography.Text>
          ),
        },
      ]}
    />
  );
}
