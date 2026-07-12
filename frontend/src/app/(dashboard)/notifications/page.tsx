'use client';

import { Flex, Typography } from 'antd';
import { CheckCheck, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { NotificationCard } from '@/components/notification/NotificationCard';
import { useNotifications } from '@/contexts/NotificationContext';
import { notificationApi } from '@/services/notification.service';
import {
  NOTIFICATION_TYPES,
  type Notification,
  type NotificationType,
  type NotificationView,
} from '@/types/notification.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const PAGE_SIZE = 30;

const VIEW_OPTIONS: { label: string; value: NotificationView }[] = [
  { label: 'All', value: 'all' },
  { label: 'Unread', value: 'unread' },
  { label: 'Read', value: 'read' },
  { label: 'Starred', value: 'starred' },
  { label: 'Archived', value: 'archived' },
];

function typeLabel(type: NotificationType): string {
  return type.replaceAll('_', ' ').replace(/^./, (first) => first.toUpperCase());
}

/**
 * The full Notification Center — view tabs, type filter, debounced
 * search, cursor-paginated "Load more" (this app's standing list
 * convention over useInfiniteQuery), and per-row read/star/archive/delete
 * actions. Live inserts arrive via `NotificationProvider`'s query
 * invalidation; this page's own local list refreshes on filter change and
 * "Load more" only, so a mid-scroll socket event never yanks the list out
 * from under the reader.
 */
export default function NotificationsPage() {
  const { refreshCounts, browserPermission, requestBrowserPermission } = useNotifications();

  const [view, setView] = useState<NotificationView>('all');
  const [type, setType] = useState<NotificationType | undefined>(undefined);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Notification[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    notificationApi
      .list({ limit: PAGE_SIZE, view, type, search: search || undefined })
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
  }, [view, type, search]);

  const loadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page = await notificationApi.list({
        limit: PAGE_SIZE,
        view,
        type,
        search: search || undefined,
        cursor,
      });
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
      let updated: Notification | null = null;
      if (action === 'read') updated = await notificationApi.markRead(notification.id);
      if (action === 'unread') updated = await notificationApi.markUnread(notification.id);
      if (action === 'star') updated = await notificationApi.setStarred(notification.id, true);
      if (action === 'unstar') updated = await notificationApi.setStarred(notification.id, false);
      if (action === 'archive') updated = await notificationApi.setArchived(notification.id, true);
      if (action === 'unarchive') {
        updated = await notificationApi.setArchived(notification.id, false);
      }
      if (action === 'delete') {
        await notificationApi.remove(notification.id);
        setItems((rows) => rows.filter((row) => row.id !== notification.id));
      } else if (updated) {
        const next = updated;
        // Archiving/unarchiving moves a row OUT of the current view — drop
        // it locally rather than showing a row the active filter excludes.
        const leavesView =
          (view !== 'archived' && next.isArchived) || (view === 'archived' && !next.isArchived);
        setItems((rows) =>
          leavesView
            ? rows.filter((row) => row.id !== next.id)
            : rows.map((row) => (row.id === next.id ? next : row)),
        );
      }
      refreshCounts();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const updatedCount = await notificationApi.markAllRead();
      setItems((rows) => rows.map((row) => ({ ...row, isRead: true })));
      refreshCounts();
      messageHelper.success(`${updatedCount} notification${updatedCount === 1 ? '' : 's'} marked read`);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Everything that needs your attention, across every workspace"
        extra={
          <Flex gap={8}>
            {browserPermission === 'default' && (
              <Button onClick={() => void requestBrowserPermission()}>
                Enable browser notifications
              </Button>
            )}
            <Button icon={<CheckCheck size={14} />} onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          </Flex>
        }
      />

      <Flex align="center" gap={12} wrap="wrap" style={{ marginBottom: 16 }}>
        <Segmented<NotificationView>
          value={view}
          onChange={setView}
          options={VIEW_OPTIONS}
        />
        <Select
          allowClear
          placeholder="All types"
          style={{ width: 220 }}
          value={type}
          onChange={(value: NotificationType | undefined) => setType(value)}
          options={NOTIFICATION_TYPES.map((value) => ({ value, label: typeLabel(value) }))}
        />
        <Input
          prefix={<Search size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
          placeholder="Search notifications"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          style={{ maxWidth: 280 }}
          allowClear
        />
      </Flex>

      {isLoading ? (
        <ListRowsSkeleton rows={8} />
      ) : items.length === 0 ? (
        <EmptyState description="No notifications match this view" />
      ) : (
        <Flex vertical gap={4}>
          {items.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onAction={handleAction}
            />
          ))}
          {cursor && (
            <Flex justify="center" style={{ padding: 12 }}>
              <Button loading={isLoadingMore} onClick={loadMore}>
                Load more
              </Button>
            </Flex>
          )}
          {!cursor && items.length >= PAGE_SIZE && (
            <Typography.Text
              type="secondary"
              style={{ textAlign: 'center', padding: 12, fontSize: 12.5 }}
            >
              You&apos;ve reached the end
            </Typography.Text>
          )}
        </Flex>
      )}
    </div>
  );
}
