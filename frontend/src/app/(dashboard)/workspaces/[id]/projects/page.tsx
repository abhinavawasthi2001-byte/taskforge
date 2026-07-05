'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Col, Flex, Row } from 'antd';
import { Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { ProjectCard } from '@/components/project/ProjectCard';
import { ROUTES } from '@/constants/routes.constants';
import { useProjectContext } from '@/contexts/ProjectContext';
import { projectApi } from '@/services/project.service';
import type { Project, ProjectListFilter } from '@/types/project.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const FILTER_TABS: { key: ProjectListFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'my', label: 'My Projects' },
  { key: 'favorites', label: 'Favorites' },
  { key: 'pinned', label: 'Pinned' },
  { key: 'active', label: 'Active' },
  { key: 'planning', label: 'Planning' },
  { key: 'completed', label: 'Completed' },
  { key: 'archived', label: 'Archived' },
];

const PAGE_SIZE = 12;

/**
 * Archived/Favorite/Pinned "pages" from the spec are filter tabs here,
 * not separate routes — same consolidation reasoning as Phase 3's
 * Workspace list (Active/Archived/Owned/Joined).
 */
export default function ProjectsListPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { switchProject } = useProjectContext();

  const [filter, setFilter] = useState<ProjectListFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<Project[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const loadFirstPage = useCallback(() => {
    setIsLoading(true);
    projectApi
      .list({ workspaceId, filter, search: search || undefined, limit: PAGE_SIZE })
      .then((page) => {
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => setIsLoading(false));
  }, [workspaceId, filter, search]);

  useEffect(() => {
    loadFirstPage();
  }, [loadFirstPage]);

  const handleLoadMore = async () => {
    if (!cursor) {
      return;
    }
    setIsLoadingMore(true);
    try {
      const page = await projectApi.list({
        workspaceId,
        filter,
        search: search || undefined,
        limit: PAGE_SIZE,
        cursor,
      });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const invalidateSelector = () => {
    queryClient.invalidateQueries({ queryKey: ['projects', 'selector', workspaceId] });
  };

  const handleToggleFavorite = async (project: Project) => {
    setTogglingId(project.id);
    try {
      const { isFavorite } = await projectApi.toggleFavorite(project.id);
      setItems((previous) => previous.map((p) => (p.id === project.id ? { ...p, isFavorite } : p)));
      invalidateSelector();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  const handleTogglePin = async (project: Project) => {
    setTogglingId(project.id);
    try {
      const { isPinned } = await projectApi.togglePin(project.id);
      setItems((previous) => previous.map((p) => (p.id === project.id ? { ...p, isPinned } : p)));
      invalidateSelector();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  const handleSelect = (project: Project) => {
    switchProject(project.id);
    router.push(ROUTES.projectDashboard(workspaceId, project.id));
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Every project in this workspace you can see"
        extra={
          <Link href={ROUTES.projectCreate(workspaceId)}>
            <Button type="primary" icon={<Plus size={14} />}>
              New project
            </Button>
          </Link>
        }
      />

      <Flex vertical gap={16}>
        <Flex align="center" justify="space-between" wrap="wrap" gap={12}>
          <Tabs
            activeKey={filter}
            onChange={(key) => setFilter(key as ProjectListFilter)}
            items={FILTER_TABS.map((tab) => ({ key: tab.key, label: tab.label }))}
          />
          <Input
            prefix={<Search size={14} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
            placeholder="Search by name or key"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            style={{ width: 260 }}
            allowClear
          />
        </Flex>

        {isLoading ? (
          <Loader description="Loading projects…" />
        ) : items.length === 0 ? (
          <EmptyState description="No projects found" />
        ) : (
          <>
            <Row gutter={[16, 16]}>
              {items.map((project) => (
                <Col key={project.id} xs={24} sm={12} md={8} lg={6}>
                  <ProjectCard
                    project={project}
                    onClick={() => handleSelect(project)}
                    onToggleFavorite={() => handleToggleFavorite(project)}
                    onTogglePin={() => handleTogglePin(project)}
                    isTogglingFavorite={togglingId === project.id}
                    isTogglingPin={togglingId === project.id}
                  />
                </Col>
              ))}
            </Row>

            {cursor && (
              <Flex justify="center">
                <Button loading={isLoadingMore} onClick={handleLoadMore}>
                  Load more
                </Button>
              </Flex>
            )}
          </>
        )}
      </Flex>
    </div>
  );
}
