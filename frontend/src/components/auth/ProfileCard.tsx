'use client';

import { Flex, Typography } from 'antd';
import { Briefcase, Clock, Globe, Mail, Phone } from 'lucide-react';
import type { ReactNode } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Tag } from '@/components/ui/Tag';
import type { AuthUser } from '@/types/auth.types';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

const ROLE_LABELS: Record<AuthUser['role'], string> = {
  owner: 'Owner',
  admin: 'Admin',
  project_manager: 'Project Manager',
  developer: 'Developer',
  reporter: 'Reporter',
  guest: 'Guest',
};

function DetailRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  if (!value) {
    return null;
  }

  return (
    <Flex align="center" gap={10}>
      <span style={{ color: 'var(--tf-color-text-tertiary)', display: 'inline-flex' }}>{icon}</span>
      <Typography.Text type="secondary" style={{ fontSize: 13, width: 80 }}>
        {label}
      </Typography.Text>
      <Typography.Text style={{ fontSize: 13 }}>{value}</Typography.Text>
    </Flex>
  );
}

/** Read-only summary of the signed-in user for the My Profile page. */
export function ProfileCard({ user }: { user: AuthUser }) {
  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase();

  return (
    <Flex vertical gap={20}>
      <Flex align="center" gap={16}>
        <Avatar
          size={64}
          src={resolveAvatarUrl(user.avatarUrl)}
          style={{ backgroundColor: 'var(--tf-color-primary)', fontSize: 22, flexShrink: 0 }}
        >
          {initials}
        </Avatar>
        <Flex vertical gap={2}>
          <Flex align="center" gap={8}>
            <Typography.Title level={5} style={{ margin: 0 }}>
              {user.firstName} {user.lastName}
            </Typography.Title>
            <Tag
              style={{
                margin: 0,
                border: 'none',
                borderRadius: 6,
                background: 'var(--tf-color-primary-soft)',
                color: 'var(--tf-color-primary)',
                fontWeight: 600,
                fontSize: 11,
              }}
            >
              {ROLE_LABELS[user.role]}
            </Tag>
          </Flex>
          <Typography.Text type="secondary">@{user.username}</Typography.Text>
        </Flex>
      </Flex>

      {user.bio && <Typography.Paragraph style={{ margin: 0 }}>{user.bio}</Typography.Paragraph>}

      <Flex vertical gap={10}>
        <DetailRow icon={<Mail size={14} />} label="Email" value={user.email} />
        <DetailRow icon={<Phone size={14} />} label="Phone" value={user.phone} />
        <DetailRow icon={<Briefcase size={14} />} label="Job title" value={user.jobTitle} />
        <DetailRow icon={<Clock size={14} />} label="Timezone" value={user.timezone} />
        <DetailRow icon={<Globe size={14} />} label="Language" value={user.language} />
      </Flex>
    </Flex>
  );
}
