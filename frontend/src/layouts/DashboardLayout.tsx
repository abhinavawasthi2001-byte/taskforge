'use client';

import { Layout } from 'antd';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { AnnouncementBanner } from '@/components/notification/AnnouncementBanner';
import { CommandPalette } from '@/components/search/CommandPalette';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { useWorkspacePresence } from '@/hooks/useWorkspacePresence';

interface DashboardLayoutProps {
  children: ReactNode;
}

/**
 * Shell used by every authenticated/dashboard route: full-height sidebar
 * on the left (brand mark at its top), then a column with the top bar,
 * page content, and footer — the top bar starts after the sidebar, it
 * does not span above it.
 *
 * Also owns the app-wide Ctrl/Cmd+K Command Palette keyboard shortcut
 * (Phase 5's issue-only search, upgraded to Phase 8's cross-entity
 * `CommandPalette`) — mounted here rather than per-page since it needs to
 * work from anywhere inside the dashboard shell.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const { currentWorkspace } = useWorkspaceContext();
  // Phase 9: keep the active workspace's socket room joined from ANY page —
  // it carries presence transitions, `activity:new`, and the announcement
  // banner's live refresh.
  useWorkspacePresence(currentWorkspace?.id ?? null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <Layout hasSider style={{ minHeight: '100vh' }}>
      <Sidebar />
      <Layout>
        <Navbar />
        <AnnouncementBanner />
        <Layout.Content
          style={{ padding: 'var(--tf-space-6)', background: 'var(--tf-color-bg-page)' }}
        >
          {children}
        </Layout.Content>
        <Footer />
      </Layout>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Layout>
  );
}
