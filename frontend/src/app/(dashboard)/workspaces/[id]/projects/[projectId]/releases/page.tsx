'use client';

import { Col, Flex, Row } from 'antd';
import { Plus } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { CardGridSkeleton } from '@/components/ui/CardGridSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { ReleaseFormModal, ReleaseSummaryCard } from '@/components/release';
import { ROUTES } from '@/constants/routes.constants';
import { useProject } from '@/hooks/useProject';
import { releaseApi } from '@/services/release.service';
import type { Release } from '@/types/release.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const PAGE_SIZE = 24;

/** Release List — a project's shippable milestones. Project-scoped (not board-scoped) since a release ships work from across every board in the project. */
export default function ReleasesPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const canCreate = project?.myPermissions.includes('sprint:manage') ?? false;

  const [items, setItems] = useState<Release[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    releaseApi
      .list({ projectId, limit: PAGE_SIZE })
      .then((page) => {
        if (cancelled) return;
        setItems(page.items);
        setCursor(page.nextCursor);
      })
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const handleLoadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page = await releaseApi.list({ projectId, limit: PAGE_SIZE, cursor });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleCreate = async (values: {
    name: string;
    version: string;
    description: string;
    targetDate: string;
  }) => {
    setCreating(true);
    try {
      const release = await releaseApi.create({
        projectId,
        ...values,
        targetDate: values.targetDate || undefined,
      });
      messageHelper.success('Release created');
      setCreateOpen(false);
      router.push(ROUTES.projectRelease(workspaceId, projectId, release.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={project ? `${project.name} · Releases` : 'Releases'}
        extra={
          canCreate ? (
            <Button type="primary" icon={<Plus size={14} />} onClick={() => setCreateOpen(true)}>
              Create Release
            </Button>
          ) : null
        }
      />

      {isLoading ? (
        <CardGridSkeleton />
      ) : items.length === 0 ? (
        <EmptyState description="No releases yet" />
      ) : (
        <Flex vertical gap={16}>
          <Row gutter={[16, 16]}>
            {items.map((release) => (
              <Col key={release.id} xs={24} sm={12} md={8} lg={6}>
                <ReleaseSummaryCard
                  release={release}
                  onClick={() => router.push(ROUTES.projectRelease(workspaceId, projectId, release.id))}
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
        </Flex>
      )}

      <ReleaseFormModal
        open={createOpen}
        loading={creating}
        onSubmit={handleCreate}
        onCancel={() => setCreateOpen(false)}
      />
    </div>
  );
}
