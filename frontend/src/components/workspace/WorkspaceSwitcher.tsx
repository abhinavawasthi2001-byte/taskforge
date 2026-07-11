'use client';

import { Divider, Flex, Skeleton, Typography } from 'antd';
import { Check, ChevronDown, Plus, Search, Settings2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { Input } from '@/components/ui/Input';
import { RoleBadge } from '@/components/workspace/RoleBadge';
import { WorkspaceAvatar } from '@/components/workspace/WorkspaceAvatar';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import type { Workspace } from '@/types/workspace.types';

interface WorkspaceRowProps {
  workspace: Workspace;
  active: boolean;
  onClick: () => void;
}

function WorkspaceRow({ workspace, active, onClick }: WorkspaceRowProps) {
  return (
    <Flex
      align="center"
      gap={10}
      onClick={onClick}
      style={{
        padding: '8px 10px',
        borderRadius: 8,
        cursor: 'pointer',
        background: active ? 'var(--tf-color-primary-soft)' : 'transparent',
      }}
    >
      <WorkspaceAvatar workspace={workspace} size={30} />
      <Flex vertical style={{ minWidth: 0, flex: 1 }}>
        <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
          {workspace.name}
        </Typography.Text>
      </Flex>
      <RoleBadge role={workspace.myRole} />
      {active && <Check size={14} style={{ color: 'var(--tf-color-primary)', flexShrink: 0 }} />}
    </Flex>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Typography.Text
      type="secondary"
      style={{
        display: 'block',
        padding: '6px 10px 4px',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.4,
        textTransform: 'uppercase',
      }}
    >
      {children}
    </Typography.Text>
  );
}

interface WorkspaceSwitcherProps {
  collapsed: boolean;
}

/**
 * Sidebar workspace switcher: shows the current workspace, and on click
 * opens a searchable panel with a "Recent" section (from localStorage,
 * via WorkspaceProvider) followed by the full list, plus create/browse
 * actions. Replaces the old static "Simplified Health" placeholder.
 */
export function WorkspaceSwitcher({ collapsed }: WorkspaceSwitcherProps) {
  const router = useRouter();
  const { currentWorkspace, workspaces, recentWorkspaceIds, isLoading, switchWorkspace } =
    useWorkspaceContext();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return workspaces;
    }
    return workspaces.filter((workspace) => workspace.name.toLowerCase().includes(term));
  }, [workspaces, search]);

  const recent = useMemo(
    () =>
      recentWorkspaceIds
        .map((id) => workspaces.find((workspace) => workspace.id === id))
        .filter(
          (workspace): workspace is Workspace =>
            workspace !== undefined && workspace.id !== currentWorkspace?.id,
        ),
    [recentWorkspaceIds, workspaces, currentWorkspace],
  );

  const handleSelect = (id: string) => {
    switchWorkspace(id);
    setOpen(false);
    setSearch('');
  };

  const goTo = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  if (isLoading) {
    return (
      <div style={{ padding: '4px 12px 8px' }}>
        <Skeleton.Button active block style={{ height: 48 }} />
      </div>
    );
  }

  if (!currentWorkspace) {
    return (
      <div style={{ padding: '4px 12px 8px' }}>
        <Button block icon={<Plus size={14} />} onClick={() => goTo(ROUTES.WORKSPACE_CREATE)}>
          {!collapsed && 'Create workspace'}
        </Button>
      </div>
    );
  }

  return (
    <div style={{ padding: '4px 12px 8px', flexShrink: 0 }}>
      <Dropdown
        open={open}
        onOpenChange={setOpen}
        trigger={['click']}
        placement="bottomLeft"
        popupRender={() => (
          <div
            style={{
              width: 300,
              background: 'var(--tf-color-bg-surface)',
              border: '1px solid var(--tf-color-border)',
              borderRadius: 'var(--tf-radius-card)',
              boxShadow: 'var(--tf-shadow-md)',
              padding: 8,
            }}
          >
            <Input
              prefix={<Search size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
              placeholder="Search workspaces"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{ marginBottom: 8 }}
              autoFocus
            />

            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {!search && recent.length > 0 && (
                <>
                  <SectionLabel>Recent</SectionLabel>
                  {recent.map((workspace) => (
                    <WorkspaceRow
                      key={workspace.id}
                      workspace={workspace}
                      active={false}
                      onClick={() => handleSelect(workspace.id)}
                    />
                  ))}
                  <Divider style={{ margin: '6px 0' }} />
                </>
              )}

              <SectionLabel>{search ? 'Results' : 'All workspaces'}</SectionLabel>
              {filtered.length === 0 ? (
                <Typography.Text
                  type="secondary"
                  style={{ fontSize: 12.5, padding: '8px 10px', display: 'block' }}
                >
                  No workspaces found
                </Typography.Text>
              ) : (
                filtered.map((workspace) => (
                  <WorkspaceRow
                    key={workspace.id}
                    workspace={workspace}
                    active={workspace.id === currentWorkspace.id}
                    onClick={() => handleSelect(workspace.id)}
                  />
                ))
              )}
            </div>

            <Divider style={{ margin: '6px 0' }} />
            <Button
              type="text"
              block
              icon={<Plus size={14} />}
              onClick={() => goTo(ROUTES.WORKSPACE_CREATE)}
              style={{ justifyContent: 'flex-start' }}
            >
              Create workspace
            </Button>
            <Button
              type="text"
              block
              icon={<Settings2 size={14} />}
              onClick={() => goTo(ROUTES.WORKSPACES)}
              style={{ justifyContent: 'flex-start' }}
            >
              View all workspaces
            </Button>
          </div>
        )}
      >
        <Button
          type="text"
          block
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            height: 48,
            padding: '0 12px',
            border: '1px solid var(--tf-color-border)',
            borderRadius: 'var(--tf-radius-card)',
          }}
        >
          <Flex align="center" gap={8} style={{ minWidth: 0 }}>
            <WorkspaceAvatar workspace={currentWorkspace} size={28} />
            {!collapsed && (
              <Flex vertical align="flex-start" style={{ minWidth: 0 }}>
                <Typography.Text style={{ fontSize: 13, fontWeight: 600 }} ellipsis>
                  {currentWorkspace.name}
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                  {currentWorkspace.myRole === 'owner' ? 'Owner' : 'Member'}
                </Typography.Text>
              </Flex>
            )}
          </Flex>
          {!collapsed && (
            <ChevronDown size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />
          )}
        </Button>
      </Dropdown>
    </div>
  );
}
