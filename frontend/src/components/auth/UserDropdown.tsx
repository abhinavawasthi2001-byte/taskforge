'use client';

import { Dropdown, Flex, Typography, type MenuProps } from 'antd';
import { ChevronDown, LogOut, MonitorSmartphone, Settings, User } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { Avatar } from '@/components/ui/Avatar';
import { messageHelper } from '@/components/ui/messageHelper';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface UserDropdownProps {
  /** 'navbar' renders avatar + chevron; 'sidebar' adds name/role text. */
  variant?: 'navbar' | 'sidebar';
}

/**
 * The signed-in user's menu — used in both the Navbar (avatar trigger)
 * and the Sidebar (user card trigger). Profile/sessions navigation and
 * both logout flavors live here so the two placements never drift.
 */
export function UserDropdown({ variant = 'navbar' }: UserDropdownProps) {
  const { user, logout, logoutAll } = useAuth();
  const router = useRouter();

  if (!user) {
    return null;
  }

  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

  const menuItems: MenuProps['items'] = [
    {
      key: 'header',
      disabled: true,
      label: (
        <Flex vertical style={{ padding: '4px 0' }}>
          <Typography.Text strong>
            {user.firstName} {user.lastName}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {user.email}
          </Typography.Text>
        </Flex>
      ),
    },
    { type: 'divider' },
    { key: 'profile', label: 'My Profile', icon: <User size={16} /> },
    { key: 'sessions', label: 'Active Devices', icon: <MonitorSmartphone size={16} /> },
    { key: 'settings', label: 'Settings', icon: <Settings size={16} /> },
    { type: 'divider' },
    { key: 'logout', label: 'Log out', icon: <LogOut size={16} /> },
    { key: 'logout-all', label: 'Log out all devices', icon: <LogOut size={16} />, danger: true },
  ];

  const handleMenuClick: MenuProps['onClick'] = async ({ key }) => {
    try {
      switch (key) {
        case 'profile':
          router.push(ROUTES.PROFILE);
          break;
        case 'sessions':
          router.push(ROUTES.SESSIONS);
          break;
        case 'settings':
          router.push(ROUTES.SETTINGS);
          break;
        case 'logout':
          await logout();
          router.replace(ROUTES.LOGIN);
          break;
        case 'logout-all':
          await logoutAll();
          router.replace(ROUTES.LOGIN);
          break;
      }
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  return (
    <Dropdown
      menu={{ items: menuItems, onClick: handleMenuClick }}
      trigger={['click']}
      placement={variant === 'navbar' ? 'bottomRight' : 'topLeft'}
    >
      <Flex
        align="center"
        gap={variant === 'sidebar' ? 10 : 8}
        style={{ cursor: 'pointer', padding: variant === 'sidebar' ? '12px 20px' : '0 4px' }}
      >
        <Avatar
          src={resolveAvatarUrl(user.avatarUrl)}
          style={{ backgroundColor: 'var(--tf-color-primary)', flexShrink: 0 }}
        >
          {initials}
        </Avatar>

        {variant === 'sidebar' ? (
          <Flex vertical style={{ minWidth: 0, flex: 1 }}>
            <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
              {user.firstName} {user.lastName}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              @{user.username}
            </Typography.Text>
          </Flex>
        ) : (
          <ChevronDown size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />
        )}
      </Flex>
    </Dropdown>
  );
}
