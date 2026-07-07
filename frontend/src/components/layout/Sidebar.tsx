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
  Kanban,
  LayoutDashboard,
  LayoutGrid,
  ListTodo,
  MonitorSmartphone,
  Plug,
  Settings,
  SlidersHorizontal,
  User,
  Users,
  Zap,
  Inbox,
  Activity,
  Megaphone,
  TrendingUp,
  Cpu,
  Sliders,
  Key,
  Globe,
  GitPullRequest,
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
import { useSidebar } from '@/contexts/SidebarContext';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { useProjectContext } from '@/contexts/ProjectContext';

type SidebarMenuItem = Required<MenuProps>['items'][number];

const NAV_ICON_SIZE = 16;

/**
 * Scope workspace and project levels to map dynamic navigation paths cleanly.
 */
function buildPrimaryNavItems(workspaceId: string | null, projectId: string | null): SidebarMenuItem[] {
  const dashboardHref = workspaceId ? `/workspaces/${workspaceId}` : ROUTES.DASHBOARD;
  const inboxHref = workspaceId ? `/workspaces/${workspaceId}/inbox` : ROUTES.DASHBOARD;
  const projectsHref = workspaceId ? ROUTES.workspaceProjects(workspaceId) : ROUTES.PROJECTS;
  const issuesHref = workspaceId ? `/workspaces/${workspaceId}/issues` : ROUTES.ISSUES;
  const boardsHref = (workspaceId && projectId)
    ? `/workspaces/${workspaceId}/projects/${projectId}/boards`
    : (workspaceId ? `/workspaces/${workspaceId}/projects` : ROUTES.BOARDS);
  const sprintsHref = (workspaceId && projectId)
    ? `/workspaces/${workspaceId}/projects/${projectId}/sprints`
    : (workspaceId ? `/workspaces/${workspaceId}/projects` : ROUTES.SPRINTS);
  const announcementsHref = workspaceId ? `/workspaces/${workspaceId}/announcements` : ROUTES.DASHBOARD;
  const activityHref = workspaceId ? `/workspaces/${workspaceId}/activity` : ROUTES.DASHBOARD;
  const reportsHref = workspaceId ? `/workspaces/${workspaceId}/reports` : ROUTES.REPORTS;
  const analyticsHref = workspaceId ? `/workspaces/${workspaceId}/analytics` : ROUTES.DASHBOARD;
  const documentsHref = (workspaceId && projectId)
    ? `/workspaces/${workspaceId}/projects/${projectId}/notes`
    : (workspaceId ? `/workspaces/${workspaceId}/projects` : ROUTES.DOCUMENTS);
  const usersHref = workspaceId ? `/workspaces/${workspaceId}/members` : ROUTES.USERS;
  const customFieldsHref = workspaceId ? `/workspaces/${workspaceId}/custom-fields` : ROUTES.DASHBOARD;
  const workflowsHref = workspaceId ? `/workspaces/${workspaceId}/workflows` : ROUTES.DASHBOARD;
  const automationHref = workspaceId ? `/workspaces/${workspaceId}/automation` : ROUTES.DASHBOARD;
  const webhooksHref = workspaceId ? `/workspaces/${workspaceId}/webhooks` : ROUTES.DASHBOARD;
  const apiTokensHref = workspaceId ? `/workspaces/${workspaceId}/api-tokens` : ROUTES.DASHBOARD;

  return [
    {
      key: dashboardHref,
      icon: <LayoutDashboard size={NAV_ICON_SIZE} />,
      label: <Link href={dashboardHref}>Dashboard</Link>,
    },
    {
      key: inboxHref,
      icon: <Inbox size={NAV_ICON_SIZE} />,
      label: <Link href={inboxHref}>Inbox</Link>,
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
      key: announcementsHref,
      icon: <Megaphone size={NAV_ICON_SIZE} />,
      label: <Link href={announcementsHref}>Announcements</Link>,
    },
    {
      key: activityHref,
      icon: <Activity size={NAV_ICON_SIZE} />,
      label: <Link href={activityHref}>Activity Center</Link>,
    },
    {
      key: analyticsHref,
      icon: <TrendingUp size={NAV_ICON_SIZE} />,
      label: <Link href={analyticsHref}>BI Analytics</Link>,
    },
    {
      key: reportsHref,
      icon: <ChartColumn size={NAV_ICON_SIZE} />,
      label: <Link href={reportsHref}>Reports</Link>,
    },
    {
      key: ROUTES.CALENDAR,
      icon: <Calendar size={NAV_ICON_SIZE} />,
      label: <Link href={ROUTES.CALENDAR}>Calendar</Link>,
    },
    {
      key: documentsHref,
      icon: <FileText size={NAV_ICON_SIZE} />,
      label: <Link href={documentsHref}>Documents</Link>,
    },
    {
      key: usersHref,
      icon: <Users size={NAV_ICON_SIZE} />,
      label: <Link href={usersHref}>Users</Link>,
    },
    {
      key: customFieldsHref,
      icon: <Sliders size={NAV_ICON_SIZE} />,
      label: <Link href={customFieldsHref}>Custom Fields</Link>,
    },
    {
      key: workflowsHref,
      icon: <GitPullRequest size={NAV_ICON_SIZE} />,
      label: <Link href={workflowsHref}>Workflows</Link>,
    },
    {
      key: automationHref,
      icon: <Cpu size={NAV_ICON_SIZE} />,
      label: <Link href={automationHref}>Automation</Link>,
    },
    {
      key: webhooksHref,
      icon: <Globe size={NAV_ICON_SIZE} />,
      label: <Link href={webhooksHref}>Webhooks</Link>,
    },
    {
      key: apiTokensHref,
      icon: <Key size={NAV_ICON_SIZE} />,
      label: <Link href={apiTokensHref}>API Keys (PAT)</Link>,
    },
  ];
}

function buildSettingsNavItems(workspaceId: string | null): SidebarMenuItem[] {
  const settingsHref = workspaceId ? `/workspaces/${workspaceId}/settings` : ROUTES.SETTINGS;
  const notificationSettingsHref = workspaceId ? `/workspaces/${workspaceId}/notification-settings` : ROUTES.NOTIFICATIONS;

  return [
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
      key: settingsHref,
      icon: <Settings size={NAV_ICON_SIZE} />,
      label: <Link href={settingsHref}>Settings</Link>,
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
      key: notificationSettingsHref,
      icon: <Bell size={NAV_ICON_SIZE} />,
      label: <Link href={notificationSettingsHref}>Notification Settings</Link>,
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
  const settingsNavItems = buildSettingsNavItems(currentWorkspace?.id ?? null);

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
