'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { ProjectStatusItem } from '@/types/project.types';

interface StatusBadgeProps {
  status: Pick<ProjectStatusItem, 'name' | 'color'>;
}

/** A project's custom issue-workflow status (e.g. "In Review") — distinct from `ProjectLifecycleStatusBadge`. */
export function StatusBadge({ status }: StatusBadgeProps) {
  return <SoftPill color={status.color}>{status.name}</SoftPill>;
}
