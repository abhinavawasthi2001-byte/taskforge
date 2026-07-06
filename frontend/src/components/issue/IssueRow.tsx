'use client';

import { Flex, Typography, Space, Tooltip, Tag } from 'antd';
import { Layers, Calendar } from 'lucide-react';

import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { IssueStatusBadge } from '@/components/issue/IssueStatusBadge';
import { IssuePriorityBadge } from '@/components/issue/IssuePriorityBadge';
import { AssigneeAvatar } from '@/components/issue/AssigneeAvatar';
import type { Issue } from '@/types/issue.types';
import type { ProjectStatusItem, ProjectPriority, ProjectMember } from '@/types/project.types';

interface IssueRowProps {
  issue: Issue;
  statuses?: ProjectStatusItem[];
  priorities?: ProjectPriority[];
  members?: ProjectMember[];
  onClick?: () => void;
}

export function IssueRow({ issue, statuses = [], priorities = [], members = [], onClick }: IssueRowProps) {
  const status = statuses.find((s) => s.id === issue.statusId);
  const priority = priorities.find((p) => p.id === issue.priorityId);
  const assigneeMember = members.find((m) => m.user.id === issue.assigneeId);
  const assigneeUser = assigneeMember?.user || null;

  const getSprintName = (sprintId?: string | null) => {
    if (sprintId === '607f1f77bcf86cd799439011') return 'Sprint 1';
    if (sprintId === '607f1f77bcf86cd799439012') return 'Sprint 2';
    if (sprintId === '607f1f77bcf86cd799439013') return 'Sprint 3';
    return null;
  };

  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px',
        borderBottom: '1px solid var(--tf-border-color, #f0f0f0)',
        cursor: 'pointer',
        background: 'var(--tf-bg-component, #fff)',
        transition: 'background 0.2s',
      }}
      className="tf-issue-row"
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'var(--tf-bg-hover, #fafafa)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'var(--tf-bg-component, #fff)';
      }}
    >
      <Flex align="center" gap={12} style={{ flex: 1, minWidth: 0 }}>
        {/* Issue ID and Type */}
        <Flex align="center" gap={8} style={{ width: 100, flexShrink: 0 }}>
          <IssueTypeBadge type={issue.issueType} />
          <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
            {issue.key}
          </Typography.Text>
        </Flex>

        {/* Title */}
        <Typography.Text
          strong
          ellipsis
          style={{
            margin: 0,
            fontSize: 14,
            color: 'var(--tf-text-title, #1f1f1f)',
            flex: 1,
          }}
        >
          {issue.title}
        </Typography.Text>
      </Flex>

      {/* Right controls: status, priority, story points, assignee */}
      <Flex align="center" gap={16} style={{ flexShrink: 0 }}>
        {getSprintName(issue.sprintId) && (
          <Tag color="blue" style={{ margin: 0, borderRadius: 4, fontSize: 10 }}>
            {getSprintName(issue.sprintId)}
          </Tag>
        )}

        {status && <IssueStatusBadge status={status} />}
        {priority && <IssuePriorityBadge priority={priority} />}

        {issue.storyPoints !== null && (
          <Tooltip title="Story Points">
            <Tag color="purple" style={{ margin: 0, borderRadius: 12, fontSize: 11 }}>
              <Flex align="center" gap={4}>
                <Layers size={10} />
                {issue.storyPoints}
              </Flex>
            </Tag>
          </Tooltip>
        )}

        {issue.dueDate && (
          <Tooltip title={`Due date: ${new Date(issue.dueDate).toLocaleDateString()}`}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              <Flex align="center" gap={4}>
                <Calendar size={12} />
                {new Date(issue.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </Flex>
            </Typography.Text>
          </Tooltip>
        )}

        <AssigneeAvatar user={assigneeUser} />
      </Flex>
    </div>
  );
}
