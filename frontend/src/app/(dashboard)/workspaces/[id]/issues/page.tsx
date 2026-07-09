'use client';

import { useParams } from 'next/navigation';

import { PageHeader } from '@/components/ui/PageHeader';
import { IssuesListView } from '@/components/issue/IssuesListView';

/** The primary nav's workspace-wide "Issues" page — every issue across every project the user can see in this workspace, with "My Issues" as the default-feeling filter set. */
export default function WorkspaceIssuesPage() {
  const { id: workspaceId } = useParams<{ id: string }>();

  return (
    <div>
      <PageHeader title="Issues" subtitle="Every issue across this workspace's projects" />
      <IssuesListView workspaceId={workspaceId} />
    </div>
  );
}
