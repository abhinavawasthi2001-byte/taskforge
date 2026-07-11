'use client';

import { Flex, Layout, Menu, Typography, type MenuProps } from 'antd';
import {
  Bell,
  Calendar,
  ChevronsLeft,
  ChevronsRight,
  ChartColumn,
  FileText,
  GitBranch,
  History,
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  MonitorSmartphone,
  Plug,
  Rocket,
  Search as SearchIcon,
  Settings,
  SlidersHorizontal,
  Star,
  User,
  Users,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { UserDropdown } from '@/components/auth/UserDropdown';
import { Badge } from '@/components/ui/Badge';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { ProjectSwitcher } from '@/components/project/ProjectSwitcher';
import { WorkspaceSwitcher } from '@/components/workspace/WorkspaceSwitcher';
import { env } from '@/constants/env.constants';
import { ROUTES } from '@/constants/routes.constants';
import { useProjectContext } from '@/contexts/ProjectContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';

type SidebarMenuItem = Required<MenuProps>['items'][number];

const NAV_ICON_SIZE = 16;

/**
 * "Projects"/"Issues" are scoped to the active WORKSPACE (Phase 4/5);
 * "Boards" (Phase 6) is scoped one level deeper, to the active PROJECT —
 * there's no workspace-wide boards list, since a board only ever belongs
 * to one project (see docs/phase-6-boards.md). Without an active project
 * this falls back to the Projects list (pick one, then use its own
 * "Boards" quick-link) rather than the static `/boards` placeholder route,
 * which has no page behind it and was a dead end from anywhere outside
 * an already-selected project.
 *
 * "Sprints" (Phase 7) is scoped a level deeper still, to a BOARD (a
 * sprint always belongs to one board — see docs/phase-7-sprints.md), so
 * with no active project there's nowhere more specific to land than the
 * SAME Boards fallback: pick a board, then use its own "Sprints" tab.
 * "Releases" is project-scoped like Boards (not board-scoped), so it
 * reuses the Projects fallback directly.
 */
function buildPrimaryNavItems(workspaceId: string | null, projectId: string | null): SidebarMenuItem[] {
  const projectsHref = workspaceId ? ROUTES.workspaceProjects(workspaceId) : ROUTES.PROJECTS;
  const issuesHref = workspaceId ? ROUTES.workspaceIssues(workspaceId) : ROUTES.ISSUES;
  const boardsHref =
    workspaceId && projectId ? ROUTES.projectBoards(workspaceId, projectId) : projectsHref;
  const sprintsHref = boardsHref;
  const releasesHref =
    workspaceId && projectId ? ROUTES.projectReleases(workspaceId, projectId) : projectsHref;
  // Search/Favorites/Recent Activity (Phase 8) are workspace-scoped, not project-scoped — same fallback shape as Issues.
  const searchHref = workspaceId ? ROUTES.workspaceSearch(workspaceId) : ROUTES.WORKSPACES;
  const favoritesHref = workspaceId ? ROUTES.workspaceFavorites(workspaceId) : ROUTES.WORKSPACES;
  const recentActivityHref = workspaceId ? ROUTES.workspaceRecentActivity(workspaceId) : ROUTES.WORKSPACES;

  return [
    {
      key: ROUTES.DASHBOARD,
      icon: <LayoutDashboard size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.DASHBOARD}>Dashboard</Link>,
    },
    {
      key: issuesHref,
      icon: <ListTodo size={NAV_ICON_SIZE} />,
      label: <Link href={issuesHref}>Issues</Link>,
    },
    {
      key: projectsHref,
      icon: <LayoutGrid size={NAV_ICON_SIZE} />,
      label: <Link href={projectsHref}>Projects</Link>,
    },
    {
      key: boardsHref,
      icon: <Kanban size={NAV_ICON_SIZE} />,
      label: <Link href={boardsHref}>Boards</Link>,
    },
    {
      key: sprintsHref,
      icon: <Zap size={NAV_ICON_SIZE} />,
      label: <Link href={sprintsHref}>Sprints</Link>,
    },
    {
      key: releasesHref,
      icon: <Rocket size={NAV_ICON_SIZE} />,
      label: <Link href={releasesHref}>Releases</Link>,
    },
    {
      key: searchHref,
      icon: <SearchIcon size={NAV_ICON_SIZE} />,
      label: <Link href={searchHref}>Advanced Search</Link>,
    },
    {
      key: favoritesHref,
      icon: <Star size={NAV_ICON_SIZE} />,
      label: <Link href={favoritesHref}>Favorites</Link>,
    },
    {
      key: recentActivityHref,
      icon: <History size={NAV_ICON_SIZE} />,
      label: <Link href={recentActivityHref}>Recent Activity</Link>,
    },
    {
      key: ROUTES.REPORTS,
      icon: <ChartColumn size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.REPORTS}>Reports</Link>,
    },
    {
      key: ROUTES.CALENDAR,
      icon: <Calendar size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.CALENDAR}>Calendar</Link>,
    },
    {
      key: ROUTES.DOCUMENTS,
      icon: <FileText size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.DOCUMENTS}>Documents</Link>,
    },
    {
      key: ROUTES.USERS,
      icon: <Users size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.USERS}>Users</Link>,
    },
  ];
}

const SETTINGS_NAV_ITEMS: SidebarMenuItem[] = [
  {
    key: ROUTES.PROFILE,
    icon: <User size={NAV_ICON_SIZE} />,
    label: <Link href={ROUTES.PROFILE}>My Profile</Link>,
  },
  {
    key: ROUTES.SESSIONS,
    icon: <MonitorSmartphone size={NAV_ICON_SIZE} />,
    label: <Link href={ROUTES.SESSIONS}>Active Devices</Link>,
  },
  {
    key: ROUTES.SETTINGS,
    icon: <Settings size={NAV_ICON_SIZE} />,
    label: <Link href={ROUTES.SETTINGS}>Settings</Link>,
  },
  {
    key: ROUTES.INTEGRATIONS,
    icon: <Plug size={NAV_ICON_SIZE} />,
    label: <Link href={ROUTES.INTEGRATIONS}>Integrations</Link>,
  },
  {
    key: ROUTES.CUSTOM_FIELDS,
    icon: <SlidersHorizontal size={NAV_ICON_SIZE} />,
    label: <Link href={ROUTES.CUSTOM_FIELDS}>Custom Fields</Link>,
  },
  {
    key: ROUTES.WORKFLOWS,
    icon: <GitBranch size={NAV_ICON_SIZE} />,
    label: <Link href={ROUTES.WORKFLOWS}>Workflows</Link>,
  },
  {
    key: ROUTES.NOTIFICATIONS,
    icon: <Bell size={NAV_ICON_SIZE} />,
    label: (
      <Flex align="center" justify="space-between">
        <Link href={ROUTES.NOTIFICATIONS}>Notifications</Link>
        <Badge count={3} size="small" />
      </Flex>
    ),
  },
];

function SectionLabel({ children, collapsed }: { children: string; collapsed: boolean }) {
  if (collapsed) {
    return null;
  }

  return (
    <Typography.Text
      type="secondary"
      style={{
        display: 'block',
        padding: '16px 24px 8px',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
      }}
    >
      {children}
    </Typography.Text>
  );
}

/**
 * Full-height primary navigation: brand mark at the top, workspace
 * switcher directly beneath it, nav sections, and the user's profile
 * card + collapse control at the bottom. Width and collapsed state come
 * from `useSidebar` so the Navbar's toggle button and this component's
 * own "Collapse" control stay in sync.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggleCollapsed } = useSidebar();
  const { currentWorkspace } = useWorkspaceContext();
  const { currentProject } = useProjectContext();
  const primaryNavItems = buildPrimaryNavItems(currentWorkspace?.id ?? null, currentProject?.id ?? null);

  return (
    <Layout.Sider
      width={260}
      collapsedWidth={80}
      collapsed={collapsed}
      trigger={null}
      style={{
        background: 'var(--tf-color-bg-surface)',
        borderRight: '1px solid var(--tf-color-border)',
        transition: `width var(--tf-transition-fast)`,
        height: '100vh',
        position: 'sticky',
        insetBlockStart: 0,
        overflow: 'hidden',
      }}
    >
      <Flex vertical style={{ height: '100%' }}>
        <Flex
          align="center"
          gap={10}
          style={{ height: 'var(--tf-navbar-height)', padding: '0 20px', flexShrink: 0 }}
        >
          <BrandMark size={32} />
          {!collapsed && (
            <Typography.Title level={5} style={{ margin: 0 }}>
              {env.appName}
            </Typography.Title>
          )}
        </Flex>

        <WorkspaceSwitcher collapsed={collapsed} />
        <ProjectSwitcher collapsed={collapsed} />

        <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 8 }}>
          <Menu
            mode="inline"
            inlineCollapsed={collapsed}
            selectedKeys={[pathname]}
            items={primaryNavItems}
            style={{ border: 'none', background: 'transparent' }}
          />

          <SectionLabel collapsed={collapsed}>Settings</SectionLabel>
          <Menu
            mode="inline"
            inlineCollapsed={collapsed}
            selectedKeys={[pathname]}
            items={SETTINGS_NAV_ITEMS}
            style={{ border: 'none', background: 'transparent' }}
          />
        </div>

        <div style={{ borderTop: '1px solid var(--tf-color-border)', flexShrink: 0 }}>
          {!collapsed ? (
            <UserDropdown variant="sidebar" />
          ) : (
            <Flex justify="center" style={{ padding: '12px 0' }}>
              <UserDropdown variant="navbar" />
            </Flex>
          )}

          <Button
            type="text"
            block
            onClick={toggleCollapsed}
            icon={collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            style={{
              justifyContent: collapsed ? 'center' : 'flex-start',
              padding: collapsed ? 0 : '0 20px',
              height: 40,
            }}
          >
            {!collapsed && 'Collapse'}
          </Button>
        </div>
      </Flex>
    </Layout.Sider>
  );
}
