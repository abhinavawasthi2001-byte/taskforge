'use client';

import { Flex, Typography } from 'antd';
import { Laptop, MapPin, Smartphone } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Tag } from '@/components/ui/Tag';
import type { AuthSession } from '@/types/auth.types';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface SessionCardProps {
  session: AuthSession;
  onRevoke: (sessionId: string) => void;
  isRevoking: boolean;
}

/** One row on the Active Devices screen: device, IP, last active, revoke. */
export function SessionCard({ session, onRevoke, isRevoking }: SessionCardProps) {
  const DeviceIcon = /android|ios/i.test(session.os) ? Smartphone : Laptop;

  return (
    <Flex
      align="center"
      justify="space-between"
      gap={16}
      style={{
        padding: 'var(--tf-space-4) var(--tf-space-5)',
        border: '1px solid var(--tf-color-border)',
        borderRadius: 'var(--tf-radius-control)',
        background: 'var(--tf-color-bg-surface)',
      }}
    >
      <Flex align="center" gap={12} style={{ minWidth: 0 }}>
        <Flex
          align="center"
          justify="center"
          style={{
            width: 40,
            height: 40,
            borderRadius: 'var(--tf-radius-card)',
            background: 'var(--tf-color-primary-soft)',
            color: 'var(--tf-color-primary)',
            flexShrink: 0,
          }}
        >
          <DeviceIcon size={18} />
        </Flex>

        <Flex vertical gap={2} style={{ minWidth: 0 }}>
          <Flex align="center" gap={8}>
            <Typography.Text strong style={{ fontSize: 14 }}>
              {session.browser} · {session.os}
            </Typography.Text>
            {session.isCurrent && (
              <Tag
                style={{
                  margin: 0,
                  border: 'none',
                  borderRadius: 6,
                  background: 'var(--tf-color-success-soft)',
                  color: 'var(--tf-color-success)',
                  fontWeight: 600,
                  fontSize: 11,
                }}
              >
                This device
              </Tag>
            )}
          </Flex>
          <Flex align="center" gap={6}>
            <MapPin size={12} style={{ color: 'var(--tf-color-text-tertiary)' }} />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {session.ipAddress || 'Unknown IP'} · {session.location} · Active{' '}
              {formatRelativeTime(session.lastActiveAt)}
            </Typography.Text>
          </Flex>
        </Flex>
      </Flex>

      {!session.isCurrent && (
        <Popconfirm
          title="Log out this device?"
          description="It will need to sign in again."
          okText="Log out"
          onConfirm={() => onRevoke(session.id)}
        >
          <Button danger size="small" loading={isRevoking}>
            Log out
          </Button>
        </Popconfirm>
      )}
    </Flex>
  );
}
