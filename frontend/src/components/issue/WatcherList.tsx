'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Select, Button, Space, Typography, List, Flex, Tooltip } from 'antd';
import { Eye, EyeOff, UserPlus, Trash2 } from 'lucide-react';

import { issueApi } from '@/services/issue.service';
import { useIssueWatchers } from '@/hooks/useIssues';
import { Avatar } from '@/components/ui/Avatar';
import { messageHelper } from '@/components/ui/messageHelper';
import type { ProjectMember } from '@/types/project.types';

interface WatcherListProps {
  issueId: string;
  currentUserId: string;
  projectMembers?: ProjectMember[];
  editable?: boolean;
}

export function WatcherList({
  issueId,
  currentUserId,
  projectMembers = [],
  editable = true,
}: WatcherListProps) {
  const queryClient = useQueryClient();
  const { data: watchers = [], isLoading } = useIssueWatchers(issueId);

  // Check if current user is watching
  const isWatching = watchers.some((w) => w.user.id === currentUserId);

  // Mutations
  const addWatcherMutation = useMutation({
    mutationFn: (userId?: string) => issueApi.addWatcher(issueId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-watchers', issueId] });
      messageHelper.success('Added watcher');
    },
  });

  const removeWatcherMutation = useMutation({
    mutationFn: (userId: string) => issueApi.removeWatcher(issueId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-watchers', issueId] });
      messageHelper.success('Removed watcher');
    },
  });

  const handleToggleWatch = () => {
    if (!editable) return;
    if (isWatching) {
      removeWatcherMutation.mutate(currentUserId);
    } else {
      addWatcherMutation.mutate(currentUserId);
    }
  };

  const handleAddWatcher = (userId: string) => {
    if (watchers.some((w) => w.user.id === userId)) {
      messageHelper.warning('User is already watching this issue');
      return;
    }
    addWatcherMutation.mutate(userId);
  };

  // Filter project members who are not already watching
  const availableMembers = projectMembers.filter(
    (m) => !watchers.some((w) => w.user.id === m.user.id),
  );

  return (
    <div>
      <Flex align="center" justify="space-between" style={{ marginBottom: 12 }}>
        <Space>
          <Eye size={16} style={{ color: 'var(--tf-text-secondary, #8c8c8c)' }} />
          <Typography.Text strong>Watchers ({watchers.length})</Typography.Text>
        </Space>
        {editable && (
          <Button
            size="small"
            type={isWatching ? 'dashed' : 'primary'}
            icon={isWatching ? <EyeOff size={12} /> : <Eye size={12} />}
            onClick={handleToggleWatch}
          >
            {isWatching ? 'Stop Watching' : 'Watch Issue'}
          </Button>
        )}
      </Flex>

      {/* Add other watchers dropdown */}
      {editable && availableMembers.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <Select
            showSearch
            placeholder="Add watcher…"
            style={{ width: '100%' }}
            optionFilterProp="label"
            onChange={handleAddWatcher}
            value={null} // Keep it empty so it acts as an action
            options={availableMembers.map((m) => ({
              value: m.user.id,
              label: `${m.user.firstName} ${m.user.lastName} (@${m.user.username})`,
            }))}
            dropdownRender={(menu) => (
              <div>
                <div style={{ padding: '4px 8px', fontWeight: 600, fontSize: 11, color: '#999' }}>
                  Project Members
                </div>
                {menu}
              </div>
            )}
          />
        </div>
      )}

      {/* Watchers list */}
      <List
        size="small"
        loading={isLoading}
        dataSource={watchers}
        style={{ maxHeight: 200, overflowY: 'auto' }}
        renderItem={(item) => (
          <List.Item
            actions={
              editable && (item.user.id === currentUserId || watchers.some((w) => w.user.id === currentUserId))
                ? [
                    <Button
                      key="delete"
                      type="text"
                      danger
                      size="small"
                      icon={<Trash2 size={12} />}
                      onClick={() => removeWatcherMutation.mutate(item.user.id)}
                    />,
                  ]
                : []
            }
            style={{ padding: '6px 0' }}
          >
            <Space>
              <Avatar src={item.user.avatarUrl} size="small">
                {item.user.firstName[0]?.toUpperCase() || '?'}
              </Avatar>
              <div>
                <Typography.Text style={{ fontSize: 12, fontWeight: 500, display: 'block' }}>
                  {item.user.firstName} {item.user.lastName}
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 10, display: 'block' }}>
                  @{item.user.username}
                </Typography.Text>
              </div>
            </Space>
          </List.Item>
        )}
      />
    </div>
  );
}
