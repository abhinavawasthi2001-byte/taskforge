'use client';

import { Flex, Layout, Space, Typography, type MenuProps } from 'antd';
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
import type { ReactNode } from 'react';

import { UserDropdown } from '@/components/auth/UserDropdown';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { useSidebar } from '@/contexts/SidebarContext';
import { useThemeMode, type ThemeMode } from '@/theme';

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

const NOTIFICATIONS_MENU_ITEMS: MenuProps['items'] = [
  { key: 'header', label: <Typography.Text strong>Notifications</Typography.Text>, disabled: true },
  { type: 'divider' },
  { key: 'n1', label: 'Neha Sharma commented on BUG-245' },
  { key: 'n2', label: 'Sprint 24 is 68% complete' },
  { key: 'n3', label: 'Landing page redesign is due in 3 days' },
];

/**
 * Global app bar: sidebar toggle, search, notifications, theme switcher,
 * quick-create, and the profile menu. Rendered to the right of the
 * full-height sidebar. Purely presentational aside from the
 * sidebar-collapse and theme-mode state it reads from context.
 */
export function Navbar() {
  const { toggleCollapsed } = useSidebar();
  const { mode, setMode } = useThemeMode();

  const themeMenuItems: MenuProps['items'] = THEME_MODES.map((themeMode) => ({
    key: themeMode,
    icon: THEME_MENU_ICON[themeMode],
    label: THEME_LABEL[themeMode],
  }));

  const handleNewMenuClick: MenuProps['onClick'] = ({ key }) => {
    messageHelper.info(`"${key}" isn't available yet — coming in a later phase.`);
  };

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
          <IconButton icon={<MenuIcon size={18} />} onClick={toggleCollapsed} aria-label="Toggle sidebar" />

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
            menu={{ items: NOTIFICATIONS_MENU_ITEMS }}
            trigger={['click']}
            placement="bottomRight"
          >
            <IconButton aria-label="Notifications">
              <Badge count={3} size="small">
                <Bell size={18} />
              </Badge>
            </IconButton>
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
            <IconButton aria-label="Change theme">{THEME_ICON[mode]}</IconButton>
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
              <IconButton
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
