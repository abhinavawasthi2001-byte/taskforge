'use client';

import { Card, Flex, Typography, Tooltip, Tag } from 'antd';
import { Award, Calendar, Layers } from 'lucide-react';
import Link from 'next/link';

import { Avatar } from '@/components/ui/Avatar';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { PriorityBadge } from '@/components/project/PriorityBadge';
import { StatusBadge } from '@/components/project/StatusBadge';
import { LabelBadge } from '@/components/project/LabelBadge';
import type { Issue } from '@/types/issue.types';
import type { ProjectStatusItem, ProjectPriority, ProjectLabel, ProjectMember } from '@/types/project.types';
import { ROUTES } from '@/constants/routes.constants';

interface IssueCardProps {
  issue: Issue;
  statuses?: ProjectStatusItem[];
  priorities?: ProjectPriority[];
  labels?: ProjectLabel[];
  members?: ProjectMember[];
  onClick?: () => void;
}

export function IssueCard({ issue, statuses = [], priorities = [], labels = [], members = [], onClick }: IssueCardProps) {
  const status = statuses.find((s) => s.id === issue.statusId);
  const priority = priorities.find((p) => p.id === issue.priorityId);
  
  // Resolve labels
  const issueLabels = (issue.labels || [])
    .map((id) => labels.find((l) => l.id === id))
    .filter((l): l is ProjectLabel => !!l);

  // Resolve assignee
  const assigneeMember = members.find((m) => m.user.id === issue.assigneeId);
  const assigneeUser = assigneeMember?.user || null;

  const getSprintName = (sprintId?: string | null) => {
    if (sprintId === '607f1f77bcf86cd799439011') return 'Sprint 1';
    if (sprintId === '607f1f77bcf86cd799439012') return 'Sprint 2';
    if (sprintId === '607f1f77bcf86cd799439013') return 'Sprint 3';
    return null;
  };

  return (
    <Card
      hoverable
      onClick={onClick}
      style={{
        marginBottom: 8,
        borderRadius: 8,
        borderColor: 'var(--tf-border-color, #f0f0f0)',
        background: 'var(--tf-bg-component, #fff)',
      }}
      bodyStyle={{ padding: '12px 16px' }}
    >
      <Flex vertical gap={8}>
        {/* Top bar: Issue ID, type badge, assignee */}
        <Flex align="center" justify="space-between">
          <Flex align="center" gap={6}>
            <IssueTypeBadge type={issue.issueType} />
            <Typography.Text type="secondary" style={{ fontSize: 12, fontWeight: 600 }}>
              {issue.key}
            </Typography.Text>
          </Flex>
          {assigneeUser ? (
            <Tooltip title={`Assignee: ${assigneeUser.firstName} ${assigneeUser.lastName}`}>
              <Avatar src={assigneeUser.avatarUrl} size="small">
                {assigneeUser.firstName[0]}
              </Avatar>
            </Tooltip>
          ) : (
            <Avatar size="small" style={{ backgroundColor: '#ccc' }}>
              U
            </Avatar>
          )}
        </Flex>

        {/* Title */}
        <Typography.Paragraph
          ellipsis={{ rows: 2 }}
          style={{ margin: 0, fontWeight: 500, fontSize: 14, color: 'var(--tf-text-title, #1f1f1f)' }}
        >
          {issue.title}
        </Typography.Paragraph>

        {/* Labels list */}
        {issueLabels.length > 0 && (
          <Flex gap={4} wrap>
            {issueLabels.map((l) => (
              <LabelBadge key={l.id} label={l} />
            ))}
          </Flex>
        )}

        {/* Bottom bar: Status, priority, story points, due date */}
        <Flex align="center" justify="space-between" style={{ marginTop: 4, flexWrap: 'wrap', gap: 6 }}>
          <Flex align="center" gap={6}>
            {status && <StatusBadge status={status} />}
            {priority && <PriorityBadge priority={priority} />}
          </Flex>

          <Flex align="center" gap={12}>
            {getSprintName(issue.sprintId) && (
              <Tag color="blue" style={{ margin: 0, borderRadius: 4, fontSize: 10 }}>
                {getSprintName(issue.sprintId)}
              </Tag>
            )}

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
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  <Flex align="center" gap={4}>
                    <Calendar size={10} />
                    {new Date(issue.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </Flex>
                </Typography.Text>
              </Tooltip>
            )}
          </Flex>
        </Flex>
      </Flex>
    </Card>
  );
}
