'use client';

import { Flex, Typography } from 'antd';
import { Archive, Users } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { RoleBadge } from '@/components/workspace/RoleBadge';
import { VisibilityBadge } from '@/components/workspace/VisibilityBadge';
import { WorkspaceAvatar } from '@/components/workspace/WorkspaceAvatar';
import type { Workspace } from '@/types/workspace.types';

interface WorkspaceCardProps {
  workspace: Workspace;
  onClick?: () => void;
}

/** Grid card for the Workspaces List page — logo, name, role, visibility, description. */
export function WorkspaceCard({ workspace, onClick }: WorkspaceCardProps) {
  return (
    <Card
      hoverable
      onClick={onClick}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: '1px solid var(--tf-color-border)',
        cursor: onClick ? 'pointer' : 'default',
      }}
      styles={{ body: { padding: 'var(--tf-space-5)' } }}
    >
      <Flex vertical gap={12}>
        <Flex align="center" justify="space-between">
          <WorkspaceAvatar workspace={workspace} size={44} />
          {workspace.isArchived ? (
            <Archive size={16} style={{ color: 'var(--tf-color-text-tertiary)' }} />
          ) : null}
        </Flex>

        <Flex vertical gap={2}>
          <Typography.Text strong ellipsis style={{ fontSize: 15 }}>
            {workspace.name}
          </Typography.Text>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>
            {workspace.description || 'No description'}
          </Typography.Text>
        </Flex>

        <Flex align="center" gap={8} wrap="wrap">
          <RoleBadge role={workspace.myRole} />
          <VisibilityBadge visibility={workspace.visibility} />
        </Flex>

        {workspace.size ? (
          <Flex align="center" gap={6} style={{ color: 'var(--tf-color-text-tertiary)' }}>
            <Users size={13} />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {workspace.size} people
            </Typography.Text>
          </Flex>
        ) : null}
      </Flex>
    </Card>
  );
}
