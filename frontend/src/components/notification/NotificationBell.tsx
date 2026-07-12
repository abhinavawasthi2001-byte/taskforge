'use client';

import { Flex, Typography } from 'antd';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { NotificationCard } from '@/components/notification/NotificationCard';
import { ROUTES } from '@/constants/routes.constants';
import { useNotifications } from '@/contexts/NotificationContext';
import { notificationApi } from '@/services/notification.service';
import type { Notification } from '@/types/notification.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const DRAWER_PAGE_SIZE = 15;

/**
 * The Navbar bell — live unread badge from `NotificationProvider` (socket
 * driven, never polled) opening a drawer with the most recent
 * notifications. The drawer is a quick triage surface: recent items,
 * mark-all-read, and links out to the full Notifications page and
 * settings. Full filtering/search/infinite scroll live on the page, not
 * here.
 */
export function NotificationBell() {
  const { unreadCount, refreshCounts } = useNotifications();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsLoading(true);
    notificationApi
      .list({ limit: DRAWER_PAGE_SIZE })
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
  }, [open]);

  const handleAction: Parameters<typeof NotificationCard>[0]['onAction'] = async (
    action,
    notification,
  ) => {
    try {
      if (action === 'read') {
        const updated = await notificationApi.markRead(notification.id);
        setItems((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
      } else if (action === 'star' || action === 'unstar') {
        const updated = await notificationApi.setStarred(notification.id, action === 'star');
        setItems((rows) => rows.map((row) => (row.id === updated.id ? updated : row)));
      }
      refreshCounts();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setItems((rows) => rows.map((row) => ({ ...row, isRead: true })));
      refreshCounts();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  return (
    <>
      <IconButton aria-label="Notifications" onClick={() => setOpen(true)}>
        <Badge count={unreadCount} size="small" overflowCount={99}>
          <Bell size={18} />
        </Badge>
      </IconButton>

      <Drawer
        title={
          <Flex align="center" justify="space-between">
            <Typography.Text strong>Notifications</Typography.Text>
            <Flex gap={4} align="center">
              <Button
                type="text"
                size="small"
                icon={<CheckCheck size={14} />}
                onClick={handleMarkAllRead}
                disabled={unreadCount === 0}
              >
                Mark all read
              </Button>
              <Link href={ROUTES.NOTIFICATION_SETTINGS} onClick={() => setOpen(false)}>
                <IconButton size="small" icon={<Settings size={14} />} aria-label="Notification settings" />
              </Link>
            </Flex>
          </Flex>
        }
        open={open}
        onClose={() => setOpen(false)}
        width={420}
        styles={{ body: { padding: 8 } }}
      >
        {isLoading ? (
          <ListRowsSkeleton rows={6} />
        ) : items.length === 0 ? (
          <EmptyState description="You're all caught up" />
        ) : (
          <Flex vertical gap={2}>
            {items.map((notification) => (
              <div key={notification.id} onClick={() => setOpen(false)}>
                <NotificationCard notification={notification} onAction={handleAction} compact />
              </div>
            ))}
          </Flex>
        )}

        <Flex justify="center" style={{ padding: 12 }}>
          <Link href={ROUTES.NOTIFICATIONS} onClick={() => setOpen(false)}>
            <Button type="text" size="small">
              View all notifications
            </Button>
          </Link>
        </Flex>
      </Drawer>
    </>
  );
}
