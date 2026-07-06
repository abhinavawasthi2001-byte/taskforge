'use client';

import { StatusBadge } from '@/components/project/StatusBadge';
import type { ProjectStatusItem } from '@/types/project.types';

interface IssueStatusBadgeProps {
  status: Pick<ProjectStatusItem, 'name' | 'color'>;
}

export function IssueStatusBadge({ status }: IssueStatusBadgeProps) {
  return <StatusBadge status={status} />;
}
