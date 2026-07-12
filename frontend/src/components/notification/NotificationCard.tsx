'use client';

import { Flex, Typography } from 'antd';
import {
  Archive,
  ArchiveRestore,
  AtSign,
  Bell,
  CheckCheck,
  GitPullRequest,
  Mail,
  MailOpen,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  Rocket,
  Star,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { Dropdown } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { Tooltip } from '@/components/ui/Tooltip';
import { UserAvatar } from '@/components/issue/UserAvatar';
import type { Notification } from '@/types/notification.types';
import { buildNotificationRoute } from '@/utils/buildNotificationRoute.util';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

const TYPE_ICONS: Record<Notification['type'], LucideIcon> = {
  issue_assigned: UserPlus,
  issue_mention: AtSign,
  comment_mention: AtSign,
  issue_commented: MessageSquare,
  issue_updated: GitPullRequest,
  issue_status_changed: CheckCheck,
  issue_priority_changed: GitPullRequest,
  sprint_started: Zap,
  sprint_completed: Zap,
  project_added: Users,
  workspace_invitation: Mail,
  member_joined: UserPlus,
  member_left: UserMinus,
  release_published: Rocket,
  announcement_published: Megaphone,
  system: Bell,
};

export interface NotificationCardProps {
  notification: Notification;
  /** Persist a state change (read/star/archive/delete) — the card is presentational; pages own the API calls + refetch. */
  onAction: (
    action: 'read' | 'unread' | 'star' | 'unstar' | 'archive' | 'unarchive' | 'delete',
    notification: Notification,
  ) => void;
  /** Compact rows for the Bell drawer; full rows for the Notifications/Inbox pages. */
  compact?: boolean;
}

/**
 * One notification row, shared by the Bell drawer and the
 * Notifications/Inbox pages. Clicking the body deep-links (and marks
 * read); the unread state renders as a primary dot + tinted background
 * rather than bold-vs-regular text, which stops being scannable past a
 * dozen rows.
 */
export function NotificationCard({ notification, onAction, compact = false }: NotificationCardProps) {
  const router = useRouter();
  const Icon = TYPE_ICONS[notification.type] ?? Bell;

  const handleOpen = () => {
    if (!notification.isRead) onAction('read', notification);
    const route = buildNotificationRoute(notification);
    if (route) router.push(route);
  };

  const menuItems: { key: string; label: string; icon: ReactNode; danger?: boolean }[] = [
    notification.isRead
      ? { key: 'unread', label: 'Mark as unread', icon: <Mail size={14} /> }
      : { key: 'read', label: 'Mark as read', icon: <MailOpen size={14} /> },
    notification.isArchived
      ? { key: 'unarchive', label: 'Unarchive', icon: <ArchiveRestore size={14} /> }
      : { key: 'archive', label: 'Archive', icon: <Archive size={14} /> },
    { key: 'delete', label: 'Delete', icon: <Trash2 size={14} />, danger: true },
  ];

  return (
    <Flex
      gap={12}
      align="flex-start"
      style={{
        padding: compact ? '10px 12px' : '12px 16px',
        borderRadius: 'var(--tf-radius-card)',
        background: notification.isRead ? 'transparent' : 'var(--tf-color-primary-soft)',
        cursor: 'pointer',
      }}
      onClick={handleOpen}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: 'var(--tf-color-bg-subtle)',
          color: 'var(--tf-color-text-secondary)',
          flexShrink: 0,
        }}
      >
        <Icon size={15} />
      </span>

      <Flex vertical gap={2} style={{ flex: 1, minWidth: 0 }}>
        <Typography.Text
          strong={!notification.isRead}
          style={{ fontSize: 13.5 }}
          ellipsis={compact}
        >
          {notification.title}
        </Typography.Text>
        {notification.body && (
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }} ellipsis={compact}>
            {notification.body}
          </Typography.Text>
        )}
        <Flex align="center" gap={6}>
          {notification.actor && (
            <UserAvatar user={notification.actor} size={16} showTooltip={false} />
          )}
          <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
            {formatRelativeTime(notification.createdAt)}
          </Typography.Text>
        </Flex>
      </Flex>

      <Flex align="center" gap={2} onClick={(event) => event.stopPropagation()}>
        {!notification.isRead && (
          <span
            aria-label="Unread"
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--tf-color-primary)',
              marginRight: 4,
            }}
          />
        )}
        <Tooltip title={notification.isStarred ? 'Unstar' : 'Star'}>
          <IconButton
            size="small"
            icon={
              <Star
                size={14}
                fill={notification.isStarred ? 'var(--tf-color-warning)' : 'none'}
                color={notification.isStarred ? 'var(--tf-color-warning)' : undefined}
              />
            }
            onClick={() => onAction(notification.isStarred ? 'unstar' : 'star', notification)}
          />
        </Tooltip>
        {!compact && (
          <Dropdown
            trigger={['click']}
            menu={{
              items: menuItems,
              onClick: ({ key, domEvent }) => {
                domEvent.stopPropagation();
                onAction(key as Parameters<NotificationCardProps['onAction']>[0], notification);
              },
            }}
          >
            <IconButton size="small" icon={<MoreHorizontal size={14} />} aria-label="More actions" />
          </Dropdown>
        )}
      </Flex>
    </Flex>
  );
}
