'use client';

import { Flex, Typography } from 'antd';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { ROUTES } from '@/constants/routes.constants';
import { useIssueSubtasks } from '@/hooks/useIssueSubtasks';
import { issueApi } from '@/services/issue.service';
import type { IssueListItem } from '@/types/issue.types';

interface SubtasksPanelProps {
  parentIssueId: string;
  projectId: string;
  workspaceId: string;
}

/** "Nested Tasks / Progress / Hierarchy" (spec) — a subtask is just an Issue with `parentIssueId` set, so creating one is the normal create-issue flow with that field pre-filled. */
export function SubtasksPanel({ parentIssueId, projectId, workspaceId }: SubtasksPanelProps) {
  const { data: subtasks, refetch } = useIssueSubtasks(parentIssueId);
  const [title, setTitle] = useState('');
  const [creating, setCreating] = useState(false);

  const items: IssueListItem[] = subtasks ?? [];
  const doneCount = items.filter((item) => item.completedAt).length;

  const createSubtask = async () => {
    if (!title.trim()) return;
    setCreating(true);
    try {
      await issueApi.create({ projectId, title: title.trim(), type: 'subtask', parentIssueId });
      setTitle('');
      refetch();
    } finally {
      setCreating(false);
    }
  };

  return (
    <Flex vertical gap={12}>
      {items.length > 0 && (
        <Progress
          percent={Math.round((doneCount / items.length) * 100)}
          size="small"
          format={() => `${doneCount}/${items.length}`}
        />
      )}

      {items.length === 0 ? (
        <EmptyState description="No sub-tasks yet" />
      ) : (
        <Flex vertical gap={6}>
          {items.map((item) => (
            <Flex key={item.id} align="center" gap={8}>
              <IssueTypeBadge type={item.type} showLabel={false} size={13} />
              <Link
                href={ROUTES.issueDetail(workspaceId, item.projectId, item.id)}
                style={{ flex: 1, minWidth: 0 }}
              >
                <Typography.Text ellipsis style={{ fontSize: 13, display: 'block' }}>
                  {item.key} — {item.title}
                </Typography.Text>
              </Link>
              <UserAvatar user={item.assignee} size={20} />
            </Flex>
          ))}
        </Flex>
      )}

      <Flex gap={6}>
        <Input
          placeholder="Add a sub-task…"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onPressEnter={createSubtask}
        />
        <Button icon={<Plus size={14} />} loading={creating} onClick={createSubtask}>
          Add
        </Button>
      </Flex>
    </Flex>
  );
}
