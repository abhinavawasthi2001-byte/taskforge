'use client';

import { Flex, Layout, Menu, Typography, type MenuProps } from 'antd';
import {
  Bell,
  Calendar,
  ChevronsLeft,
  ChevronsRight,
  ChartColumn,
  FileText,
  History,
  Inbox,
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  Megaphone,
  Rocket,
  Search as SearchIcon,
  Settings,
  Star,
  User,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { UserDropdown } from '@/components/auth/UserDropdown';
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

const NAV_ICON_SIZE = 18;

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
  const hasProject = Boolean(workspaceId && projectId);
  const projectsHref = workspaceId ? ROUTES.workspaceProjects(workspaceId) : ROUTES.PROJECTS;
  const issuesHref = workspaceId ? ROUTES.workspaceIssues(workspaceId) : ROUTES.ISSUES;
  const boardsHref =
    workspaceId && projectId ? ROUTES.projectBoards(workspaceId, projectId) : projectsHref;
  const sprintsHref = boardsHref;
  const releasesHref =
    workspaceId && projectId ? ROUTES.projectReleases(workspaceId, projectId) : projectsHref;
  // Advanced Search (Phase 8) is workspace-scoped, not project-scoped — same fallback shape as Issues.
  const searchHref = workspaceId ? ROUTES.workspaceSearch(workspaceId) : ROUTES.WORKSPACES;
  const announcementsHref = workspaceId
    ? ROUTES.workspaceAnnouncements(workspaceId)
    : ROUTES.WORKSPACES;

  /**
   * Boards/Sprints/Releases fall back to a shared URL (Projects' own list,
   * or — for Sprints, always — Boards' own page) when there's nothing more
   * specific to link to. antd's Menu highlights EVERY item whose `key`
   * matches `selectedKeys`, so two items sharing a literal href/key both
   * lit up simultaneously once you actually land on that shared page (the
   * bug: Boards+Sprints both showing "active" at once). Suffixing the key
   * only in fallback mode keeps navigation identical while making sure
   * only the page's true "owner" item (or none, for Sprints, which never
   * has an owned page of its own — see the doc comment above) highlights.
   */
  const navKey = (href: string, isFallback: boolean, discriminator: string) =>
    isFallback ? `${href}#${discriminator}` : href;

  return [
    {
      key: ROUTES.DASHBOARD,
      icon: <LayoutDashboard size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.DASHBOARD}>Overview</Link>,
    },
    {
      key: issuesHref,
      icon: <ListTodo size={NAV_ICON_SIZE} />,
      label: <Link href={issuesHref}>Issues</Link>,
    },
    {
      key: ROUTES.INBOX,
      icon: <Inbox size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.INBOX}>Inbox</Link>,
    },
    {
      key: projectsHref,
      icon: <LayoutGrid size={NAV_ICON_SIZE} />,
      label: <Link href={projectsHref}>Projects</Link>,
    },
    {
      key: navKey(boardsHref, !hasProject, 'boards'),
      icon: <Kanban size={NAV_ICON_SIZE} />,
      label: <Link href={boardsHref}>Boards</Link>,
    },
    {
      // Always suffixed, never highlighted on its own — Sprints has no page
      // of its own at this nav level, it's purely a shortcut onto Boards'.
      key: navKey(sprintsHref, true, 'sprints'),
      icon: <Zap size={NAV_ICON_SIZE} />,
      label: <Link href={sprintsHref}>Sprints</Link>,
    },
    {
      key: navKey(releasesHref, !hasProject, 'releases'),
      icon: <Rocket size={NAV_ICON_SIZE} />,
      label: <Link href={releasesHref}>Releases</Link>,
    },
    {
      key: searchHref,
      icon: <SearchIcon size={NAV_ICON_SIZE} />,
      label: <Link href={searchHref}>Advanced Search</Link>,
    },
    {
      key: ROUTES.ACTIVITY,
      icon: <History size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.ACTIVITY}>Activity</Link>,
    },
    {
      key: announcementsHref,
      icon: <Megaphone size={NAV_ICON_SIZE} />,
      label: <Link href={announcementsHref}>Announcements</Link>,
    },
    {
      key: ROUTES.CALENDAR,
      icon: <Calendar size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.CALENDAR}>Calendar</Link>,
    },
    {
      key: ROUTES.REPORTS,
      icon: <ChartColumn size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.REPORTS}>Reports</Link>,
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

/**
 * Quick-access shortcuts, not a duplicate of the primary nav's own
 * "Advanced Search" item — "My Issues"/"Assigned to me" deep-link into the
 * Issues page pre-filtered (`?filter=`, read by `IssuesListView` via its
 * `initialFilter` prop) rather than opening on the unfiltered "all" view;
 * "Starred Issues"/"Recently Viewed" reuse Phase 8's existing
 * Favorites/Recent Activity pages.
 */
function buildFavoritesNavItems(workspaceId: string | null): SidebarMenuItem[] {
  const issuesHref = workspaceId ? ROUTES.workspaceIssues(workspaceId) : ROUTES.ISSUES;
  const favoritesHref = workspaceId ? ROUTES.workspaceFavorites(workspaceId) : ROUTES.WORKSPACES;
  const recentActivityHref = workspaceId ? ROUTES.workspaceRecentActivity(workspaceId) : ROUTES.WORKSPACES;

  return [
    {
      key: `${issuesHref}?filter=my_issues`,
      icon: <User size={NAV_ICON_SIZE} />,
      label: <Link href={`${issuesHref}?filter=my_issues`}>My Issues</Link>,
    },
    {
      key: `${issuesHref}?filter=assigned_to_me`,
      icon: <UserCheck size={NAV_ICON_SIZE} />,
      label: <Link href={`${issuesHref}?filter=assigned_to_me`}>Assigned to me</Link>,
    },
    {
      key: favoritesHref,
      icon: <Star size={NAV_ICON_SIZE} />,
      label: <Link href={favoritesHref}>Starred Issues</Link>,
    },
    {
      key: recentActivityHref,
      icon: <History size={NAV_ICON_SIZE} />,
      label: <Link href={recentActivityHref}>Recently Viewed</Link>,
    },
  ];
}

/**
 * Deliberately compact — "Active Devices" stays reachable via the
 * bottom `UserDropdown`'s own menu instead of being duplicated here.
 * Integrations/Custom Fields/Workflows/a plain `/settings` landing page
 * were dropped rather than kept as dead links — none of them have a page
 * behind their route yet (see routes.constants.ts's own doc comment).
 */
function buildSettingsNavItems(workspaceId: string | null): SidebarMenuItem[] {
  const workspaceSettingsHref = workspaceId ? ROUTES.workspaceSettings(workspaceId) : ROUTES.WORKSPACES;

  return [
    {
      key: ROUTES.PROFILE,
      icon: <User size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.PROFILE}>My Profile</Link>,
    },
    {
      key: ROUTES.NOTIFICATION_SETTINGS,
      icon: <Bell size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.NOTIFICATION_SETTINGS}>Notifications</Link>,
    },
    {
      key: workspaceSettingsHref,
      icon: <Settings size={NAV_ICON_SIZE} />,
      label: <Link href={workspaceSettingsHref}>Workspace Settings</Link>,
    },
  ];
}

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
 * Full-height primary navigation: brand mark at the top (its own
 * white-surface header strip, set off from the sidebar's own slightly
 * off-white body), workspace switcher directly beneath it, nav sections,
 * and the user's profile card + collapse control at the bottom. Width and
 * collapsed state come from `useSidebar` so the Navbar's toggle button and
 * this component's own "Collapse" control stay in sync.
 */
export function Sidebar() {
  const pathname = usePathname();
  const { collapsed, toggleCollapsed } = useSidebar();
  const { currentWorkspace } = useWorkspaceContext();
  const { currentProject } = useProjectContext();
  const workspaceId = currentWorkspace?.id ?? null;
  const primaryNavItems = buildPrimaryNavItems(workspaceId, currentProject?.id ?? null);
  const favoritesNavItems = buildFavoritesNavItems(workspaceId);
  const settingsNavItems = buildSettingsNavItems(workspaceId);

  return (
    <Layout.Sider
      width={260}
      collapsedWidth={80}
      collapsed={collapsed}
      trigger={null}
      style={{
        background: 'var(--tf-color-bg-sidebar)',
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
          style={{
            height: 'var(--tf-navbar-height)',
            padding: '0 20px',
            flexShrink: 0,
            background: 'var(--tf-color-bg-surface)',
          }}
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

          <SectionLabel collapsed={collapsed}>Favorites</SectionLabel>
          <Menu
            mode="inline"
            inlineCollapsed={collapsed}
            selectedKeys={[pathname]}
            items={favoritesNavItems}
            style={{ border: 'none', background: 'transparent' }}
          />

          <SectionLabel collapsed={collapsed}>Settings</SectionLabel>
          <Menu
            mode="inline"
            inlineCollapsed={collapsed}
            selectedKeys={[pathname]}
            items={settingsNavItems}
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
