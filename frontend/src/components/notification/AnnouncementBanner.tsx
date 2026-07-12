'use client';

import { Flex, Typography } from 'antd';
import { Megaphone, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { IconButton } from '@/components/ui/IconButton';
import { ROUTES } from '@/constants/routes.constants';
import { useAnnouncements } from '@/hooks/useAnnouncements';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';

const DISMISSED_STORAGE_KEY = 'taskforge-dismissed-announcements';

function readDismissed(): string[] {
  try {
    const raw = window.localStorage.getItem(DISMISSED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * The workspace's most important active announcement (pinned first, then
 * newest), pinned under the Navbar. Dismissal is per-announcement,
 * per-browser (localStorage) — dismissing is "I've read this," not
 * "delete it for everyone," which only `workspace:manage` holders can do
 * from the Announcements page. Live updates ride the workspace room's
 * `announcement:new` (via `useWorkspacePresence` wherever it's mounted)
 * plus this component's own query.
 */
export function AnnouncementBanner() {
  const { currentWorkspace } = useWorkspaceContext();
  const { data } = useAnnouncements(currentWorkspace?.id ?? null, true, 5);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    setDismissedIds(readDismissed());
  }, []);

  const announcement = data?.items.find((entry) => !dismissedIds.includes(entry.id));
  if (!currentWorkspace || !announcement) return null;

  const dismiss = () => {
    const next = [...new Set([...readDismissed(), announcement.id])].slice(-100);
    window.localStorage.setItem(DISMISSED_STORAGE_KEY, JSON.stringify(next));
    setDismissedIds(next);
  };

  return (
    <Flex
      align="center"
      gap={10}
      style={{
        padding: '8px 24px',
        background: 'var(--tf-color-primary-soft)',
        borderBottom: '1px solid var(--tf-color-border)',
      }}
    >
      <Megaphone size={15} style={{ color: 'var(--tf-color-primary)', flexShrink: 0 }} />
      <Typography.Text ellipsis style={{ flex: 1, fontSize: 13 }}>
        <Typography.Text strong>{announcement.title}</Typography.Text>
        {announcement.body ? ` — ${announcement.body}` : ''}
      </Typography.Text>
      <Link
        href={ROUTES.workspaceAnnouncements(currentWorkspace.id)}
        style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}
      >
        View all
      </Link>
      <IconButton size="small" icon={<X size={14} />} onClick={dismiss} aria-label="Dismiss announcement" />
    </Flex>
  );
}
