'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { IssuesListView } from '@/components/issue/IssuesListView';
import { ROUTES } from '@/constants/routes.constants';
import { useProject } from '@/hooks/useProject';

/** One project's own Issues tab — one level below the project dashboard (Workspace → Projects → Selected Project → Issues). */
export default function ProjectIssuesPage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const canCreate = project?.myPermissions.includes('issue:create') ?? false;

  // "C" — the spec's "Create Issue" keyboard shortcut, scoped to this page since it needs project context.
  useEffect(() => {
    if (!canCreate) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.toLowerCase() === 'c') {
        router.push(ROUTES.issueCreate(workspaceId, projectId));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canCreate, router, workspaceId, projectId]);

  return (
    <div>
      <PageHeader
        title={project ? `${project.name} · Issues` : 'Issues'}
        extra={
          canCreate ? (
            <Link href={ROUTES.issueCreate(workspaceId, projectId)}>
              <Button type="primary" icon={<Plus size={14} />}>
                Create Issue
              </Button>
            </Link>
          ) : null
        }
      />
      <IssuesListView workspaceId={workspaceId} projectId={projectId} />
    </div>
  );
}
