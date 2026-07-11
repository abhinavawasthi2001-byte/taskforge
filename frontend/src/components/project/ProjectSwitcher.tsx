'use client';

import { Divider, Flex, Skeleton, Typography } from 'antd';
import { Check, ChevronDown, LayoutGrid, Plus, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { Input } from '@/components/ui/Input';
import { ProjectAvatar } from '@/components/project/ProjectAvatar';
import { ProjectRoleBadge } from '@/components/project/ProjectRoleBadge';
import { ROUTES } from '@/constants/routes.constants';
import { useProjectContext } from '@/contexts/ProjectContext';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import type { Project } from '@/types/project.types';

interface ProjectRowProps {
  project: Project;
  active: boolean;
  onClick: () => void;
}

function ProjectRow({ project, active, onClick }: ProjectRowProps) {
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
      <ProjectAvatar project={project} size={28} />
      <Flex vertical style={{ minWidth: 0, flex: 1 }}>
        <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
          {project.name}
        </Typography.Text>
      </Flex>
      <ProjectRoleBadge role={project.myRole} />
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

interface ProjectSwitcherProps {
  collapsed: boolean;
}

/**
 * Sidebar project switcher, one level below WorkspaceSwitcher (Workspace
 * → Projects → Selected Project). Renders nothing if no workspace is
 * active — a project always belongs to exactly one workspace. Selecting
 * a project both updates ProjectProvider's context AND navigates to that
 * project's dashboard, unlike WorkspaceSwitcher (which only updates
 * context) — there's no "workspace-level landing page" a project
 * selection needs to preserve staying on.
 */
export function ProjectSwitcher({ collapsed }: ProjectSwitcherProps) {
  const router = useRouter();
  const { currentWorkspace } = useWorkspaceContext();
  const { currentProject, projects, recentProjectIds, isLoading, switchProject } =
    useProjectContext();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return projects;
    }
    return projects.filter((project) => project.name.toLowerCase().includes(term));
  }, [projects, search]);

  const recent = useMemo(
    () =>
      recentProjectIds
        .map((id) => projects.find((project) => project.id === id))
        .filter(
          (project): project is Project =>
            project !== undefined && project.id !== currentProject?.id,
        ),
    [recentProjectIds, projects, currentProject],
  );

  if (!currentWorkspace) {
    return null;
  }

  const workspaceId = currentWorkspace.id;

  const handleSelect = (project: Project) => {
    switchProject(project.id);
    setOpen(false);
    setSearch('');
    router.push(ROUTES.projectDashboard(workspaceId, project.id));
  };

  const goTo = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  if (isLoading) {
    return (
      <div style={{ padding: '0 12px 8px' }}>
        <Skeleton.Button active block style={{ height: 40 }} />
      </div>
    );
  }

  return (
    <div style={{ padding: '0 12px 8px', flexShrink: 0 }}>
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
              placeholder="Search projects"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              style={{ marginBottom: 8 }}
              autoFocus
            />

            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {!search && recent.length > 0 && (
                <>
                  <SectionLabel>Recent</SectionLabel>
                  {recent.map((project) => (
                    <ProjectRow
                      key={project.id}
                      project={project}
                      active={false}
                      onClick={() => handleSelect(project)}
                    />
                  ))}
                  <Divider style={{ margin: '6px 0' }} />
                </>
              )}

              <SectionLabel>{search ? 'Results' : 'My Projects'}</SectionLabel>
              {filtered.length === 0 ? (
                <Typography.Text
                  type="secondary"
                  style={{ fontSize: 12.5, padding: '8px 10px', display: 'block' }}
                >
                  No projects found
                </Typography.Text>
              ) : (
                filtered.map((project) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    active={project.id === currentProject?.id}
                    onClick={() => handleSelect(project)}
                  />
                ))
              )}
            </div>

            <Divider style={{ margin: '6px 0' }} />
            <Button
              type="text"
              block
              icon={<Plus size={14} />}
              onClick={() => goTo(ROUTES.projectCreate(workspaceId))}
              style={{ justifyContent: 'flex-start' }}
            >
              New project
            </Button>
            <Button
              type="text"
              block
              icon={<LayoutGrid size={14} />}
              onClick={() => goTo(ROUTES.workspaceProjects(workspaceId))}
              style={{ justifyContent: 'flex-start' }}
            >
              View all projects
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
            height: 40,
            padding: '0 10px',
            border: '1px solid var(--tf-color-border)',
            borderRadius: 8,
          }}
        >
          <Flex align="center" gap={8} style={{ minWidth: 0 }}>
            {currentProject ? (
              <ProjectAvatar project={currentProject} size={22} />
            ) : (
              <LayoutGrid size={16} style={{ color: 'var(--tf-color-text-tertiary)' }} />
            )}
            {!collapsed && (
              <Typography.Text style={{ fontSize: 12.5, fontWeight: 600 }} ellipsis>
                {currentProject ? currentProject.name : 'Select project'}
              </Typography.Text>
            )}
          </Flex>
          {!collapsed && (
            <ChevronDown size={13} style={{ color: 'var(--tf-color-text-tertiary)' }} />
          )}
        </Button>
      </Dropdown>
    </div>
  );
}
