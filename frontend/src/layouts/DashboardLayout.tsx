'use client';

import { Layout } from 'antd';
import type { ReactNode } from 'react';

import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import CommandPalette from '@/components/search/CommandPalette';

interface DashboardLayoutProps {
  children: ReactNode;
}

/**
 * Shell used by every authenticated/dashboard route: full-height sidebar
 * on the left (brand mark at its top), then a column with the top bar,
 * page content, and footer — the top bar starts after the sidebar, it
 * does not span above it.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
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
      <CommandPalette />
    </Layout>
  );
}
