'use client';

import { Dropdown, Flex, Layout, Space, Typography, type MenuProps } from 'antd';
import {
  Bell,
  ChevronDown,
  Menu as MenuIcon,
  Monitor,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';

import { UserDropdown } from '@/components/auth/UserDropdown';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { useSidebar } from '@/contexts/SidebarContext';
import { useThemeMode, type ThemeMode } from '@/theme';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { notificationApi } from '@/services/notification.service';
import { socketService } from '@/services/socket.service';
import type { Notification } from '@/types/notification.types';

const THEME_MODES: ThemeMode[] = ['light', 'dark', 'system'];

const THEME_ICON: Record<ThemeMode, ReactNode> = {
  light: <Sun size={18} />,
  dark: <Moon size={18} />,
  system: <Monitor size={18} />,
};

const THEME_MENU_ICON: Record<ThemeMode, ReactNode> = {
  light: <Sun size={16} />,
  dark: <Moon size={16} />,
  system: <Monitor size={16} />,
};

const THEME_LABEL: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};

const NEW_MENU_ITEMS: MenuProps['items'] = [
  { key: 'issue', label: 'New Issue' },
  { key: 'project', label: 'New Project' },
  { key: 'sprint', label: 'New Sprint' },
];

export function Navbar() {
  const { toggleCollapsed } = useSidebar();
  const { mode, setMode } = useThemeMode();
  const { currentWorkspace } = useWorkspaceContext();
  const workspaceId = currentWorkspace?.id;
  const queryClient = useQueryClient();

  const themeMenuItems: MenuProps['items'] = THEME_MODES.map((themeMode) => ({
    key: themeMode,
    icon: THEME_MENU_ICON[themeMode],
    label: THEME_LABEL[themeMode],
  }));

  // Fetch unread notifications
  const { data: notifications = [] } = useQuery({
    queryKey: ['workspace-notifications-unread', workspaceId],
    queryFn: () => notificationApi.list(workspaceId || '', false),
    enabled: !!workspaceId,
  });

  useEffect(() => {
    if (!workspaceId) return;

    const handleNewNotification = (notif: Notification) => {
      queryClient.invalidateQueries({ queryKey: ['workspace-notifications-unread', workspaceId] });
      messageHelper.info(`New alert: ${notif.title}`);
    };

    socketService.on('notification:new', handleNewNotification);
    return () => {
      socketService.off('notification:new', handleNewNotification);
    };
  }, [workspaceId, queryClient]);

  const handleNewMenuClick: MenuProps['onClick'] = ({ key }) => {
    messageHelper.info(`"${key}" isn't available yet — coming in a later phase.`);
  };

  const dropdownItems: MenuProps['items'] = [
    { key: 'header', label: <Typography.Text strong>Unread Notifications</Typography.Text>, disabled: true },
    { type: 'divider' },
    ...(notifications.length === 0
      ? [{ key: 'empty', label: 'All caught up! 🎉', disabled: true }]
      : notifications.slice(0, 5).map((n) => ({
          key: n.id || n._id || '',
          label: (
            <div style={{ padding: '4px 0', maxWidth: 220 }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{n.title}</div>
              <div style={{ fontSize: 11, color: 'var(--tf-color-text-secondary)', whiteSpace: 'normal' }}>
                {n.message}
              </div>
            </div>
          ),
        }))),
    { type: 'divider' },
    {
      key: 'footer',
      label: (
        <Link
          href={`/workspaces/${workspaceId}/notifications`}
          style={{ display: 'block', textAlign: 'center', fontWeight: 600, color: '#6366f1' }}
        >
          View all notifications
        </Link>
      ),
    },
  ];

  return (
    <Layout.Header
      style={{
        background: 'var(--tf-color-bg-surface)',
        borderBottom: '1px solid var(--tf-color-border)',
        height: 'var(--tf-navbar-height)',
        lineHeight: 'var(--tf-navbar-height)',
        padding: '0 var(--tf-space-6)',
      }}
    >
      <Flex align="center" justify="space-between" gap={16} style={{ height: '100%' }}>
        <Flex align="center" gap={16} style={{ flex: 1, minWidth: 0 }}>
          <Button
            type="text"
            icon={<MenuIcon size={18} />}
            onClick={toggleCollapsed}
            aria-label="Toggle sidebar"
          />

          <Input
            prefix={<Search size={16} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
            suffix={
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                ⌘K
              </Typography.Text>
            }
            placeholder="Search issues, projects, users..."
            style={{ maxWidth: 420 }}
            aria-label="Global search"
          />
        </Flex>

        <Flex align="center" gap={8}>
          <Dropdown
            menu={{ items: dropdownItems }}
            trigger={['click']}
            placement="bottomRight"
          >
            <Button type="text" aria-label="Notifications">
              <Badge count={notifications.length} size="small">
                <Bell size={18} />
              </Badge>
            </Button>
          </Dropdown>

          <Dropdown
            menu={{
              items: themeMenuItems,
              selectedKeys: [mode],
              onClick: ({ key }) => setMode(key as ThemeMode),
            }}
            trigger={['click']}
            placement="bottomRight"
          >
            <Button type="text" aria-label="Change theme">
              {THEME_ICON[mode]}
            </Button>
          </Dropdown>

          <Space.Compact>
            <Button
              type="primary"
              icon={<Plus size={16} />}
              onClick={() =>
                messageHelper.info('"New Issue" isn\'t available yet — coming in a later phase.')
              }
            >
              New
            </Button>
            <Dropdown
              menu={{ items: NEW_MENU_ITEMS, onClick: handleNewMenuClick }}
              trigger={['click']}
            >
              <Button
                type="primary"
                icon={<ChevronDown size={16} />}
                aria-label="More create options"
              />
            </Dropdown>
          </Space.Compact>

          <UserDropdown variant="navbar" />
        </Flex>
      </Flex>
    </Layout.Header>
  );
}
