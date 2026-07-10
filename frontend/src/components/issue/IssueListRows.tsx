'use client';

import { Checkbox, Flex, Typography } from 'antd';
import { Eye } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Tooltip } from '@/components/ui/Tooltip';
import { LabelBadge, PriorityBadge, StatusBadge } from '@/components/project';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { ROUTES } from '@/constants/routes.constants';
import type { IssueListItem } from '@/types/issue.types';
import type { ProjectLabel, ProjectPriority, ProjectStatusItem } from '@/types/project.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface IssueListRowsProps {
  items: IssueListItem[];
  workspaceId: string;
  statusesById: Map<string, ProjectStatusItem>;
  prioritiesById: Map<string, ProjectPriority>;
  labelsById: Map<string, ProjectLabel>;
  /** Compact view drops labels/priority/assignee to one line — the spec's "Compact View". */
  compact?: boolean;
  selectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  /** Opens the fast-preview drawer instead of navigating — the row's title link still goes to the full page. */
  onPreview?: (issueId: string, projectId: string) => void;
}

/** The spec's "List View" (default here) and "Compact View" (`compact`) — see `IssueTable` for "Table View". */
export function IssueListRows({
  items,
  workspaceId,
  statusesById,
  prioritiesById,
  labelsById,
  compact,
  selectedIds,
  onSelectedIdsChange,
  onPreview,
}: IssueListRowsProps) {
  if (items.length === 0) {
    return <EmptyState description="No issues found" />;
  }

  return (
    <Flex vertical gap={0}>
      {items.map((issue) => {
        const status = statusesById.get(issue.statusId);
        const priority = issue.priorityId ? prioritiesById.get(issue.priorityId) : null;
        const isSelected = selectedIds?.includes(issue.id) ?? false;

        return (
          <Flex
            key={issue.id}
            align="center"
            gap={10}
            style={{
              padding: compact ? '6px 8px' : '10px 8px',
              borderBottom: '1px solid var(--tf-color-border)',
            }}
          >
            {onSelectedIdsChange && (
              <Checkbox
                checked={isSelected}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...(selectedIds ?? []), issue.id]
                    : (selectedIds ?? []).filter((id) => id !== issue.id);
                  onSelectedIdsChange(next);
                }}
              />
            )}
            <IssueTypeBadge type={issue.type} showLabel={false} size={compact ? 13 : 15} />
            <Typography.Text style={{ fontSize: 12, width: 64, flexShrink: 0 }} type="secondary">
              {issue.key}
            </Typography.Text>
            <Link
              href={ROUTES.issueDetail(workspaceId, issue.projectId, issue.id)}
              style={{ flex: 1, minWidth: 0 }}
            >
              <Typography.Text
                ellipsis
                style={{ fontSize: compact ? 12.5 : 13.5, display: 'block' }}
              >
                {issue.title}
              </Typography.Text>
            </Link>
            {status && <StatusBadge status={status} />}
            {!compact && priority && <PriorityBadge priority={priority} />}
            {!compact && (
              <Flex gap={4} style={{ minWidth: 0 }}>
                {issue.labelIds.slice(0, 3).map((id) => {
                  const label = labelsById.get(id);
                  return label ? <LabelBadge key={id} label={label} /> : null;
                })}
              </Flex>
            )}
            <UserAvatar user={issue.assignee} size={compact ? 20 : 24} />
            {!compact && (
              <Typography.Text type="secondary" style={{ fontSize: 12, width: 80, flexShrink: 0 }}>
                {formatRelativeTime(issue.updatedAt)}
              </Typography.Text>
            )}
            {onPreview && (
              <Tooltip title="Quick preview">
                <Button
                  type="text"
                  size="small"
                  icon={<Eye size={14} />}
                  onClick={() => onPreview(issue.id, issue.projectId)}
                />
              </Tooltip>
            )}
          </Flex>
        );
      })}
    </Flex>
  );
}
