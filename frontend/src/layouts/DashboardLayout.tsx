'use client';

import { Layout } from 'antd';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';

import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { GlobalIssueSearchModal } from '@/components/issue/GlobalIssueSearchModal';

interface DashboardLayoutProps {
  children: ReactNode;
}

/**
 * Shell used by every authenticated/dashboard route: full-height sidebar
 * on the left (brand mark at its top), then a column with the top bar,
 * page content, and footer — the top bar starts after the sidebar, it
 * does not span above it.
 *
 * Also owns the app-wide Ctrl/Cmd+K "Global Search" keyboard shortcut
 * (Phase 5) — mounted here rather than per-page since it needs to work
 * from anywhere inside the dashboard shell.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [searchOpen, setSearchOpen] = useState(false);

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
        <Layout.Content
          style={{ padding: 'var(--tf-space-6)', background: 'var(--tf-color-bg-page)' }}
        >
          {children}
        </Layout.Content>
        <Footer />
      </Layout>
      <GlobalIssueSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Layout>
  );
}
