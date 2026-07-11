'use client';

import { Divider, Flex, Typography } from 'antd';
import {
  Building2,
  Clock,
  FolderKanban,
  Kanban,
  MessageSquare,
  Pin,
  Plus,
  Rocket,
  Search as SearchIcon,
  Users as UsersIcon,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { IssueTypeBadge } from '@/components/issue/IssueTypeBadge';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { pinnedItemApi } from '@/services/pinnedItem.service';
import { searchApi } from '@/services/search.service';
import { buildEntityRoute } from '@/utils/buildEntityRoute.util';
import type { IssueType } from '@/types/project.types';
import type {
  GlobalSearchResult,
  PinnedEntry,
  RecentItemEntry,
  RecentSearch,
} from '@/types/search.types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface Row {
  key: string;
  icon: LucideIcon | 'issueType';
  issueType?: IssueType;
  iconColor?: string;
  title: string;
  subtitle: string;
  onActivate: () => void;
}

interface QuickAction {
  id: string;
  label: string;
  hint: string;
  href: (workspaceId: string) => string;
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: 'create-project', label: 'Create Project', hint: 'New project', href: (w) => ROUTES.projectCreate(w) },
  { id: 'go-issues', label: 'Go to Issues', hint: 'My workspace issues', href: (w) => ROUTES.workspaceIssues(w) },
  { id: 'go-projects', label: 'Go to Projects', hint: 'Browse projects', href: (w) => ROUTES.workspaceProjects(w) },
];

function RowIcon({ row }: { row: Row }) {
  if (row.icon === 'issueType' && row.issueType) {
    return <IssueTypeBadge type={row.issueType} showLabel={false} />;
  }
  const Icon = row.icon as LucideIcon;
  return <Icon size={16} color={row.iconColor ?? 'var(--tf-color-text-tertiary)'} />;
}

/**
 * The Cmd/Ctrl+K palette — replaces Phase 5's issue-only
 * `GlobalIssueSearchModal`. Empty-query state shows Pinned/Recent/Quick
 * Actions (so the palette is useful before you've typed anything, the
 * whole point of a "command palette" over a plain search box); a query of
 * 2+ characters runs `searchApi.globalSearch` and groups results by
 * entity type. One flat keyboard-navigable row list spans BOTH states so
 * arrow keys/Enter behave identically regardless of what's showing.
 */
export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { currentWorkspace, switchWorkspace } = useWorkspaceContext();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [pinned, setPinned] = useState<PinnedEntry[]>([]);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [recentItems, setRecentItems] = useState<RecentItemEntry[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      setActiveIndex(0);
      return;
    }
    Promise.all([
      pinnedItemApi.list(),
      searchApi.listRecentSearches(5),
      currentWorkspace ? searchApi.listRecentItems(currentWorkspace.id, 6) : Promise.resolve([]),
    ]).then(([pinnedRows, searches, items]) => {
      setPinned(pinnedRows);
      setRecentSearches(searches);
      setRecentItems(items);
    });
  }, [open, currentWorkspace]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults(null);
      return;
    }
    setLoading(true);
    const timeout = setTimeout(() => {
      searchApi
        .globalSearch(term)
        .then(setResults)
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timeout);
  }, [query]);

  const navigateAndClose = (path: string) => {
    router.push(path);
    onClose();
  };

  const rows = useMemo<{ heading: string; items: Row[] }[]>(() => {
    const term = query.trim();

    if (term.length < 2) {
      const groups: { heading: string; items: Row[] }[] = [];

      if (pinned.length > 0) {
        groups.push({
          heading: 'Pinned',
          items: pinned.map((item) => {
            const path = buildEntityRoute(item.entityType, item.entityId, item.route);
            return {
              key: `pinned-${item.id}`,
              icon: Pin,
              title: item.title,
              subtitle: item.subtitle,
              onActivate: () => {
                if (!path || !item.route) return;
                if (item.route.workspaceId !== currentWorkspace?.id) switchWorkspace(item.route.workspaceId);
                navigateAndClose(path);
              },
            };
          }),
        });
      }

      if (recentItems.length > 0) {
        groups.push({
          heading: 'Recently Viewed',
          items: recentItems.map((item) => {
            const path = buildEntityRoute(item.entityType, item.entityId, item.route);
            return {
              key: `recent-item-${item.id}`,
              icon: Clock,
              title: item.title,
              subtitle: item.subtitle,
              onActivate: () => {
                if (!path || !item.route) return;
                if (item.route.workspaceId !== currentWorkspace?.id) switchWorkspace(item.route.workspaceId);
                navigateAndClose(path);
              },
            };
          }),
        });
      }

      if (recentSearches.length > 0) {
        groups.push({
          heading: 'Recent Searches',
          items: recentSearches.map((entry) => ({
            key: `recent-search-${entry.id}`,
            icon: SearchIcon,
            title: entry.queryString,
            subtitle: 'Search again',
            onActivate: () => setQuery(entry.queryString),
          })),
        });
      }

      if (currentWorkspace) {
        const workspaceId = currentWorkspace.id;
        groups.push({
          heading: 'Quick Actions',
          items: QUICK_ACTIONS.map((action) => ({
            key: `action-${action.id}`,
            icon: Plus,
            title: action.label,
            subtitle: action.hint,
            onActivate: () => {
              searchApi.recordCommand(workspaceId, action.id, action.label).catch(() => undefined);
              navigateAndClose(action.href(workspaceId));
            },
          })),
        });
      }

      return groups;
    }

    if (!results) return [];
    const groups: { heading: string; items: Row[] }[] = [];

    if (results.issues?.length) {
      groups.push({
        heading: 'Issues',
        items: results.issues.map((issue) => ({
          key: `issue-${issue.id}`,
          icon: 'issueType',
          issueType: issue.type,
          title: issue.title,
          subtitle: `${issue.key} · ${issue.projectKey}`,
          onActivate: () => {
            searchApi.recordRecentItem(issue.workspaceId, 'issue', issue.id).catch(() => undefined);
            if (issue.workspaceId !== currentWorkspace?.id) switchWorkspace(issue.workspaceId);
            navigateAndClose(ROUTES.issueDetail(issue.workspaceId, issue.projectId, issue.id));
          },
        })),
      });
    }
    if (results.projects?.length) {
      groups.push({
        heading: 'Projects',
        items: results.projects.map((project) => ({
          key: `project-${project.id}`,
          icon: FolderKanban,
          title: project.name,
          subtitle: project.key,
          onActivate: () => {
            searchApi.recordRecentItem(project.workspaceId, 'project', project.id).catch(() => undefined);
            if (project.workspaceId !== currentWorkspace?.id) switchWorkspace(project.workspaceId);
            navigateAndClose(ROUTES.projectDashboard(project.workspaceId, project.id));
          },
        })),
      });
    }
    if (results.boards?.length) {
      groups.push({
        heading: 'Boards',
        items: results.boards.map((board) => ({
          key: `board-${board.id}`,
          icon: Kanban,
          title: board.name,
          subtitle: 'Board',
          onActivate: () => {
            searchApi.recordRecentItem(board.workspaceId, 'board', board.id).catch(() => undefined);
            if (board.workspaceId !== currentWorkspace?.id) switchWorkspace(board.workspaceId);
            navigateAndClose(ROUTES.projectBoard(board.workspaceId, board.projectId, board.id));
          },
        })),
      });
    }
    if (results.sprints?.length) {
      groups.push({
        heading: 'Sprints',
        items: results.sprints.map((sprint) => ({
          key: `sprint-${sprint.id}`,
          icon: Zap,
          title: sprint.name,
          subtitle: sprint.status,
          onActivate: () => {
            searchApi.recordRecentItem(sprint.workspaceId, 'sprint', sprint.id).catch(() => undefined);
            if (sprint.workspaceId !== currentWorkspace?.id) switchWorkspace(sprint.workspaceId);
            navigateAndClose(
              ROUTES.projectBoardSprint(sprint.workspaceId, sprint.projectId, sprint.boardId, sprint.id),
            );
          },
        })),
      });
    }
    if (results.releases?.length) {
      groups.push({
        heading: 'Releases',
        items: results.releases.map((release) => ({
          key: `release-${release.id}`,
          icon: Rocket,
          title: release.name,
          subtitle: release.version,
          onActivate: () => {
            searchApi.recordRecentItem(release.workspaceId, 'release', release.id).catch(() => undefined);
            if (release.workspaceId !== currentWorkspace?.id) switchWorkspace(release.workspaceId);
            navigateAndClose(ROUTES.projectRelease(release.workspaceId, release.projectId, release.id));
          },
        })),
      });
    }
    if (results.comments?.length) {
      groups.push({
        heading: 'Comments',
        items: results.comments.map((comment) => ({
          key: `comment-${comment.id}`,
          icon: MessageSquare,
          title: comment.issueTitle,
          subtitle: comment.snippet,
          onActivate: () => {
            if (!currentWorkspace) return;
            navigateAndClose(ROUTES.issueDetail(currentWorkspace.id, comment.projectId, comment.issueId));
          },
        })),
      });
    }
    if (results.users?.length) {
      groups.push({
        heading: 'People',
        items: results.users
          .filter((u) => u.id !== user?.id)
          .map((hit) => ({
            key: `user-${hit.id}`,
            icon: UsersIcon,
            title: `${hit.firstName} ${hit.lastName}`,
            subtitle: hit.email,
            onActivate: () => undefined,
          })),
      });
    }
    if (results.workspaces?.length) {
      groups.push({
        heading: 'Workspaces',
        items: results.workspaces.map((workspace) => ({
          key: `workspace-${workspace.id}`,
          icon: Building2,
          title: workspace.name,
          subtitle: workspace.slug,
          onActivate: () => {
            switchWorkspace(workspace.id);
            navigateAndClose(ROUTES.workspaceDashboard(workspace.id));
          },
        })),
      });
    }

    return groups;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- navigateAndClose/switchWorkspace are stable-enough closures rebuilt every render; re-running this memo on every keystroke's result set is the actual intent.
  }, [query, results, pinned, recentItems, recentSearches, currentWorkspace, user]);

  const flatRows = useMemo(() => rows.flatMap((group) => group.items), [rows]);

  useEffect(() => {
    setActiveIndex(0);
  }, [flatRows.length]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, flatRows.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      flatRows[activeIndex]?.onActivate();
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      destroyOnHidden
      width={640}
      style={{ top: 96 }}
      styles={{ body: { padding: 0 } }}
    >
      <Flex vertical>
        <Flex align="center" gap={10} style={{ padding: '14px 18px' }}>
          <SearchIcon size={18} color="var(--tf-color-text-tertiary)" />
          <Input
            autoFocus
            variant="borderless"
            placeholder="Search issues, projects, boards, people… or run a command"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            style={{ fontSize: 15, padding: 0 }}
          />
        </Flex>
        <Divider style={{ margin: 0 }} />

        <div ref={listRef} style={{ maxHeight: 420, overflowY: 'auto', padding: '8px 8px' }}>
          {loading && (
            <Typography.Text type="secondary" style={{ padding: '8px 10px', display: 'block' }}>
              Searching…
            </Typography.Text>
          )}

          {!loading && query.trim().length >= 2 && flatRows.length === 0 && (
            <EmptyState description="No results" />
          )}

          {!loading &&
            rows.map((group) => (
              <div key={group.heading} style={{ marginBottom: 6 }}>
                <Typography.Text
                  type="secondary"
                  style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.4, padding: '6px 10px', display: 'block' }}
                >
                  {group.heading.toUpperCase()}
                </Typography.Text>
                {group.items.map((row) => {
                  const index = flatRows.indexOf(row);
                  const active = index === activeIndex;
                  return (
                    <Flex
                      key={row.key}
                      align="center"
                      gap={10}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => row.onActivate()}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        background: active ? 'var(--tf-color-bg-surface-hover)' : undefined,
                      }}
                    >
                      <RowIcon row={row} />
                      <Flex vertical style={{ minWidth: 0, flex: 1 }}>
                        <Typography.Text ellipsis style={{ fontSize: 13.5 }}>
                          {row.title}
                        </Typography.Text>
                        <Typography.Text type="secondary" ellipsis style={{ fontSize: 11.5 }}>
                          {row.subtitle}
                        </Typography.Text>
                      </Flex>
                    </Flex>
                  );
                })}
              </div>
            ))}
        </div>

        <Divider style={{ margin: 0 }} />
        <Flex align="center" gap={14} style={{ padding: '8px 16px' }}>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            ↑↓ Navigate
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            ↵ Open
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            Esc Close
          </Typography.Text>
        </Flex>
      </Flex>
    </Modal>
  );
}
