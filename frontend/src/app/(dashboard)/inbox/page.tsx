'use client';

import { Flex, Typography } from 'antd';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { NotificationCard } from '@/components/notification/NotificationCard';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { ROUTES } from '@/constants/routes.constants';
import { useInboxSummary } from '@/hooks/useInboxSummary';
import { useNotifications } from '@/contexts/NotificationContext';
import { notificationApi } from '@/services/notification.service';
import type {
  MentionEntry,
  Notification,
  NotificationView,
  WatchedIssueEntry,
} from '@/types/notification.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const PAGE_SIZE = 30;

type InboxTab = 'assigned' | 'mentions' | 'watching' | 'unread' | 'starred' | 'archived';

/** Tabs backed by the notification list reuse it with a fixed filter; Mentions/Watching read their own sources. */
const NOTIFICATION_TAB_FILTERS: Partial<
  Record<InboxTab, { view?: NotificationView; type?: 'issue_assigned' }>
> = {
  assigned: { type: 'issue_assigned' },
  unread: { view: 'unread' },
  starred: { view: 'starred' },
  archived: { view: 'archived' },
};

function NotificationTabList({ tab }: { tab: InboxTab }) {
  const { refreshCounts } = useNotifications();
  const [items, setItems] = useState<Notification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const filters = NOTIFICATION_TAB_FILTERS[tab] ?? {};

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    notificationApi
      .list({ limit: PAGE_SIZE, ...filters })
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const loadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page = await notificationApi.list({ limit: PAGE_SIZE, cursor, ...filters });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleAction: Parameters<typeof NotificationCard>[0]['onAction'] = async (
    action,
    notification,
  ) => {
    try {
      if (action === 'delete') {
        await notificationApi.remove(notification.id);
        setItems((rows) => rows.filter((row) => row.id !== notification.id));
      } else {
        const updated =
          action === 'read'
            ? await notificationApi.markRead(notification.id)
            : action === 'unread'
              ? await notificationApi.markUnread(notification.id)
              : action === 'star' || action === 'unstar'
                ? await notificationApi.setStarred(notification.id, action === 'star')
                : await notificationApi.setArchived(notification.id, action === 'archive');
        setItems((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
      }
      refreshCounts();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  if (isLoading) return <ListRowsSkeleton rows={6} />;
  if (items.length === 0) return <EmptyState description="Nothing here" />;

  return (
    <Flex vertical gap={4}>
      {items.map((notification) => (
        <NotificationCard key={notification.id} notification={notification} onAction={handleAction} />
      ))}
      {cursor && (
        <Flex justify="center" style={{ padding: 12 }}>
          <Button loading={isLoadingMore} onClick={loadMore}>
            Load more
          </Button>
        </Flex>
      )}
    </Flex>
  );
}

function MentionsTabList() {
  const [items, setItems] = useState<MentionEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    notificationApi
      .inboxMentions({ limit: PAGE_SIZE })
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
  }, []);

  const loadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page = await notificationApi.inboxMentions({ limit: PAGE_SIZE, cursor });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  if (isLoading) return <ListRowsSkeleton rows={6} />;
  if (items.length === 0) return <EmptyState description="No one has mentioned you yet" />;

  return (
    <Flex vertical gap={4}>
      {items.map((mention) => (
        <Link
          key={mention.id}
          href={ROUTES.issueDetail(mention.workspaceId, mention.projectId, mention.issueId)}
          style={{ color: 'inherit' }}
        >
          <Flex
            gap={12}
            align="flex-start"
            style={{ padding: '12px 16px', borderRadius: 'var(--tf-radius-card)', cursor: 'pointer' }}
          >
            <UserAvatar user={mention.actor} size={28} showTooltip={false} />
            <Flex vertical gap={2} style={{ flex: 1, minWidth: 0 }}>
              <Typography.Text style={{ fontSize: 13.5 }}>
                <Typography.Text strong>
                  {mention.actor ? `${mention.actor.firstName} ${mention.actor.lastName}` : 'Someone'}
                </Typography.Text>{' '}
                mentioned you {mention.commentId ? 'in a comment' : 'in an issue description'}
              </Typography.Text>
              <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>
                {mention.snippet}
              </Typography.Text>
            </Flex>
            <Typography.Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
              {formatRelativeTime(mention.createdAt)}
            </Typography.Text>
          </Flex>
        </Link>
      ))}
      {cursor && (
        <Flex justify="center" style={{ padding: 12 }}>
          <Button loading={isLoadingMore} onClick={loadMore}>
            Load more
          </Button>
        </Flex>
      )}
    </Flex>
  );
}

function WatchingTabList() {
  const [items, setItems] = useState<WatchedIssueEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    notificationApi
      .inboxWatching({ limit: 100 })
      .then((page) => {
        if (!cancelled) setItems(page.items);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) return <ListRowsSkeleton rows={6} />;
  if (items.length === 0) return <EmptyState description="You aren't watching any issues" />;

  return (
    <Flex vertical gap={2}>
      {items.map((issue) => (
        <Link
          key={issue.id}
          href={ROUTES.issueDetail(issue.workspaceId, issue.projectId, issue.id)}
          style={{ color: 'inherit' }}
        >
          <Flex
            align="center"
            gap={10}
            style={{ padding: '10px 16px', borderRadius: 'var(--tf-radius-card)', cursor: 'pointer' }}
          >
            <Typography.Text type="secondary" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
              {issue.key}
            </Typography.Text>
            <Typography.Text ellipsis style={{ fontSize: 13.5, flex: 1 }}>
              {issue.title}
            </Typography.Text>
            {issue.isArchived && (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Archived
              </Typography.Text>
            )}
          </Flex>
        </Link>
      ))}
    </Flex>
  );
}

/**
 * My Inbox — six views over the caller's own attention surface. The tab
 * badges come from `/api/inbox`; the tab bodies are views over
 * notifications (Assigned/Unread/Starred/Archived), the mention history
 * (Mentions), and the Phase 5 watch list (Watching). No Inbox model
 * exists anywhere — see docs/phase-9-notifications.md.
 */
export default function InboxPage() {
  const { data: summary } = useInboxSummary();
  const [tab, setTab] = useState<InboxTab>('unread');

  const tabLabel = (label: string, count?: number) => (
    <Flex align="center" gap={6}>
      {label}
      {count !== undefined && count > 0 && <Badge count={count} size="small" overflowCount={99} />}
    </Flex>
  );

  return (
    <div>
      <PageHeader title="Inbox" subtitle="Work handed to you, mentions, and everything you watch" />
      <Tabs
        activeKey={tab}
        onChange={(key) => setTab(key as InboxTab)}
        items={[
          {
            key: 'unread',
            label: tabLabel('Unread', summary?.unreadCount),
            children: <NotificationTabList tab="unread" />,
          },
          {
            key: 'assigned',
            label: tabLabel('Assigned to me', summary?.assignedCount),
            children: <NotificationTabList tab="assigned" />,
          },
          {
            key: 'mentions',
            label: tabLabel('Mentions', summary?.mentionCount),
            children: <MentionsTabList />,
          },
          {
            key: 'watching',
            label: tabLabel('Watching', summary?.watchingCount),
            children: <WatchingTabList />,
          },
          {
            key: 'starred',
            label: tabLabel('Starred', summary?.starredCount),
            children: <NotificationTabList tab="starred" />,
          },
          {
            key: 'archived',
            label: tabLabel('Archived', summary?.archivedCount),
            children: <NotificationTabList tab="archived" />,
          },
        ]}
      />
    </div>
  );
}
