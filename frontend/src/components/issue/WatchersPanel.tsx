'use client';

import { Flex, Typography } from 'antd';
import { Eye, EyeOff, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { useIssueWatchers } from '@/hooks/useIssueWatchers';
import { issueApi } from '@/services/issue.service';

interface WatchersPanelProps {
  issueId: string;
}

/** Backs both "Watchers" (Add/Remove/Notify) and "Followers" (Follow/Unfollow) — see `issueWatcher.service.ts`'s doc comment for the consolidation. */
export function WatchersPanel({ issueId }: WatchersPanelProps) {
  const { user } = useAuth();
  const { data: watchers, refetch } = useIssueWatchers(issueId);

  const isWatching = !!user && (watchers ?? []).some((watcher) => watcher.user.id === user.id);

  const toggleFollow = async () => {
    if (!user) return;
    if (isWatching) {
      await issueApi.removeWatcher(issueId, user.id);
    } else {
      await issueApi.addWatcher(issueId);
    }
    refetch();
  };

  return (
    <Flex vertical gap={12}>
      <Button
        icon={isWatching ? <EyeOff size={14} /> : <Eye size={14} />}
        onClick={toggleFollow}
        block
      >
        {isWatching ? 'Unfollow' : 'Follow'}
      </Button>

      {(watchers ?? []).length === 0 ? (
        <EmptyState description="No watchers yet" />
      ) : (
        <Flex vertical gap={8}>
          {(watchers ?? []).map((watcher) => (
            <Flex key={watcher.id} align="center" gap={8}>
              <UserAvatar user={watcher.user} size={24} />
              <Typography.Text style={{ fontSize: 13, flex: 1 }}>
                {watcher.user.firstName} {watcher.user.lastName}
              </Typography.Text>
              <Button
                type="text"
                size="small"
                icon={<X size={13} />}
                onClick={async () => {
                  await issueApi.removeWatcher(issueId, watcher.user.id);
                  refetch();
                }}
              />
            </Flex>
          ))}
        </Flex>
      )}
    </Flex>
  );
}
