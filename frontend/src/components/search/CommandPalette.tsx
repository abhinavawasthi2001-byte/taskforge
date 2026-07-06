'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Modal, Input, List, Space, Badge, Empty } from 'antd';
import { useRouter, useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Search, Terminal, CornerDownLeft, Sparkles } from 'lucide-react';
import { searchApi } from '@/services/search.service';

interface CommandAction {
  id: string;
  title: string;
  shortcut?: string;
  category: 'Actions' | 'Navigation';
  action: () => void;
}

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const inputRef = useRef<any>(null);
  const router = useRouter();
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();

  // Toggle Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Set focus on input open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Fetch results when user types
  const { data: results } = useQuery({
    queryKey: ['global-search-palette', workspaceId, query],
    queryFn: () => searchApi.globalSearch(workspaceId, query),
    enabled: isOpen && !!workspaceId && query.trim().length > 1,
  });

  // Action suggestions
  const defaultActions: CommandAction[] = [
    {
      id: 'nav-issues',
      title: 'Navigate to Issues List',
      category: 'Navigation',
      action: () => router.push(`/workspaces/${workspaceId}/projects/${projectId || ''}/issues`),
    },
    {
      id: 'nav-boards',
      title: 'Navigate to Project Kanban Boards',
      category: 'Navigation',
      action: () => router.push(`/workspaces/${workspaceId}/projects/${projectId || ''}/boards`),
    },
    {
      id: 'nav-sprints',
      title: 'Go to Sprint Planning Panel',
      category: 'Navigation',
      action: () => router.push(`/workspaces/${workspaceId}/projects/${projectId || ''}/sprints`),
    },
    {
      id: 'nav-releases',
      title: 'View Product Releases & Changelog',
      category: 'Navigation',
      action: () => router.push(`/workspaces/${workspaceId}/projects/${projectId || ''}/releases`),
    },
    {
      id: 'action-notes',
      title: 'Open Markdown Notes Grid',
      category: 'Actions',
      action: () => router.push(`/workspaces/${workspaceId}/projects/${projectId || ''}/notes`),
    },
  ];

  // Filtering actions based on query
  const filteredActions = defaultActions.filter((act) =>
    act.title.toLowerCase().includes(query.toLowerCase()),
  );

  const matchedIssues = results?.issues ?? [];
  const matchedProjects = results?.projects ?? [];

  // Combine items to list for keyboard navigation
  const combinedList = [
    ...filteredActions.map((a) => ({ type: 'action' as const, payload: a })),
    ...matchedIssues.map((i) => ({ type: 'issue' as const, payload: i })),
    ...matchedProjects.map((p) => ({ type: 'project' as const, payload: p })),
  ];

  // Handle keyboard selectors
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % combinedList.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + combinedList.length) % combinedList.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      triggerItem(combinedList[selectedIndex]);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const triggerItem = (item: any) => {
    if (!item) return;
    setIsOpen(false);
    setQuery('');

    if (item.type === 'action') {
      item.payload.action();
    } else if (item.type === 'issue') {
      router.push(`/workspaces/${workspaceId}/projects/${projectId || item.payload.projectId}/issues#issue-${item.payload.id || item.payload._id}`);
    } else if (item.type === 'project') {
      router.push(`/workspaces/${workspaceId}/projects/${item.payload.id || item.payload._id}/issues`);
    }
  };

  return (
    <Modal
      open={isOpen}
      onCancel={() => setIsOpen(false)}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--tf-color-text-tertiary)' }}>
          <Space>
            <span>↑↓ Navigate</span>
            <span><CornerDownLeft size={10} /> Enter to select</span>
          </Space>
          <span>ESC to close</span>
        </div>
      }
      styles={{ body: { padding: 0 } }}
      closable={false}
      width={600}
    >
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--tf-color-border)' }}>
        <Input
          ref={inputRef}
          prefix={<Search size={18} color="var(--tf-color-text-secondary)" />}
          placeholder="Search projects, issues, pages, commands (Cmd+K)..."
          bordered={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          style={{ fontSize: 16 }}
        />
      </div>

      <div style={{ maxHeight: 350, overflowY: 'auto', padding: 12 }}>
        {combinedList.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No commands or items match search query" />
        ) : (
          <List
            dataSource={combinedList}
            renderItem={(item, index) => {
              const active = index === selectedIndex;
              return (
                <div
                  onClick={() => triggerItem(item)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    background: active ? 'var(--tf-color-bg-page)' : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Space>
                    {item.type === 'action' && <Terminal size={14} color="#6366f1" />}
                    {item.type === 'issue' && <Sparkles size={14} color="#10b981" />}
                    <span>
                      {item.type === 'action' && item.payload.title}
                      {item.type === 'issue' && (
                        <>
                          <strong style={{ marginRight: 6 }}>{item.payload.key}</strong>
                          <span>{item.payload.title}</span>
                        </>
                      )}
                      {item.type === 'project' && `Go to Project: ${item.payload.name}`}
                    </span>
                  </Space>
                  <Badge count={item.type.toUpperCase()} style={{ backgroundColor: active ? '#6366f1' : '#475569' }} />
                </div>
              );
            }}
          />
        )}
      </div>
    </Modal>
  );
}
