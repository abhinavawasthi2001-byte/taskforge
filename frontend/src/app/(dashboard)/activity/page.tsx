'use client';

import { Flex, Typography } from 'antd';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { useWorkspacePresence } from '@/hooks/useWorkspacePresence';
import { notificationApi } from '@/services/notification.service';
import {
  ACTIVITY_ACTIONS,
  type ActivityAction,
  type ActivityEntry,
} from '@/types/notification.types';
import { describeActivity } from '@/utils/describeActivity.util';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const PAGE_SIZE = 40;

type FeedScope = 'workspace' | 'everywhere';

function actionLabel(action: ActivityAction): string {
  return action.replaceAll('.', ' ').replaceAll('_', ' ');
}

/**
 * The Activity Center — the unified Phase 9 feed. "This workspace" reads
 * `/api/activity/workspace/:id`; "Everywhere" reads `/api/activity`
 * (every workspace the caller belongs to). Live refresh comes from the
 * workspace room's `activity:new` (via `useWorkspacePresence`, which this
 * page mounts anyway for its own room join); the feed starts at Phase 9
 * deployment — earlier history stays on each entity's own Activity tab.
 */
export default function ActivityCenterPage() {
  const { currentWorkspace } = useWorkspaceContext();
  const workspaceId = currentWorkspace?.id ?? null;
  useWorkspacePresence(workspaceId);

  const [scope, setScope] = useState<FeedScope>('workspace');
  const [action, setAction] = useState<ActivityAction | undefined>(undefined);
  const [items, setItems] = useState<ActivityEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const effectiveScope: FeedScope = workspaceId ? scope : 'everywhere';

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    const request =
      effectiveScope === 'workspace' && workspaceId
        ? notificationApi.workspaceActivity(workspaceId, { limit: PAGE_SIZE, action })
        : notificationApi.myActivity({ limit: PAGE_SIZE, action });
    request
      .then((page) => {
        if (cancelled) return;
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveScope, workspaceId, action, refreshKey]);

  const loadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page =
        effectiveScope === 'workspace' && workspaceId
          ? await notificationApi.workspaceActivity(workspaceId, {
              limit: PAGE_SIZE,
              action,
              cursor,
            })
          : await notificationApi.myActivity({ limit: PAGE_SIZE, action, cursor });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Activity"
        subtitle="What's happening across your projects, as it happens"
        extra={
          <Button onClick={() => setRefreshKey((key) => key + 1)} size="small">
            Refresh
          </Button>
        }
      />

      <Flex align="center" gap={12} wrap="wrap" style={{ marginBottom: 16 }}>
        {workspaceId && (
          <Segmented<FeedScope>
            value={effectiveScope}
            onChange={setScope}
            options={[
              { label: currentWorkspace?.name ?? 'This workspace', value: 'workspace' },
              { label: 'Everywhere', value: 'everywhere' },
            ]}
          />
        )}
        <Select
          allowClear
          placeholder="All activity types"
          style={{ width: 240 }}
          value={action}
          onChange={(value: ActivityAction | undefined) => setAction(value)}
          options={ACTIVITY_ACTIONS.map((value) => ({ value, label: actionLabel(value) }))}
        />
      </Flex>

      {isLoading ? (
        <ListRowsSkeleton rows={8} />
      ) : items.length === 0 ? (
        <EmptyState description="No activity yet — the unified feed records events from Phase 9 onward" />
      ) : (
        <Flex vertical gap={16}>
          {items.map((entry) => {
            const sentence = describeActivity(entry);
            const row = (
              <Flex key={entry.id} gap={12} align="flex-start">
                <UserAvatar user={entry.actor} size={30} showTooltip={false} />
                <Flex vertical gap={1} style={{ flex: 1, minWidth: 0 }}>
                  <Typography.Text style={{ fontSize: 13.5 }}>
                    <Typography.Text strong>
                      {entry.actor ? `${entry.actor.firstName} ${entry.actor.lastName}` : 'Someone'}
                    </Typography.Text>{' '}
                    {sentence}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
                    {formatRelativeTime(entry.createdAt)}
                  </Typography.Text>
                </Flex>
              </Flex>
            );

            return entry.issueId && entry.projectId ? (
              <Link
                key={entry.id}
                href={ROUTES.issueDetail(entry.workspaceId, entry.projectId, entry.issueId)}
                style={{ color: 'inherit' }}
              >
                {row}
              </Link>
            ) : (
              row
            );
          })}
          {cursor && (
            <Flex justify="center" style={{ padding: 12 }}>
              <Button loading={isLoadingMore} onClick={loadMore}>
                Load more
              </Button>
            </Flex>
          )}
        </Flex>
      )}
    </div>
  );
}
