'use client';

import { useParams, useSearchParams } from 'next/navigation';

import { PageHeader } from '@/components/ui/PageHeader';
import { IssuesListView } from '@/components/issue/IssuesListView';
import { ISSUE_LIST_FILTERS, type IssueListFilter } from '@/types/issue.types';

function readFilterParam(value: string | null): IssueListFilter | undefined {
  return ISSUE_LIST_FILTERS.includes(value as IssueListFilter) ? (value as IssueListFilter) : undefined;
}

/** The primary nav's workspace-wide "Issues" page — every issue across every project the user can see in this workspace, with "My Issues" as the default-feeling filter set. A `?filter=` query param (e.g. the Sidebar's "My Issues"/"Assigned to me" shortcuts) seeds the initial filter toggle. */
export default function WorkspaceIssuesPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const initialFilter = readFilterParam(searchParams.get('filter'));

  return (
    <div>
      <PageHeader title="Issues" subtitle="Every issue across this workspace's projects" />
      <IssuesListView workspaceId={workspaceId} initialFilter={initialFilter} />
    </div>
  );
}
