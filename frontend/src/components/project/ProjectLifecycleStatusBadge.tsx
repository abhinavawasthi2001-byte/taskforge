'use client';

import { Tag } from '@/components/ui/Tag';
import type { ProjectLifecycleStatus } from '@/types/project.types';

const LABELS: Record<ProjectLifecycleStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  completed: 'Completed',
  archived: 'Archived',
};

const COLORS: Record<ProjectLifecycleStatus, string> = {
  planning: 'default',
  active: 'success',
  completed: 'blue',
  archived: 'warning',
};

interface ProjectLifecycleStatusBadgeProps {
  status: ProjectLifecycleStatus;
}

/** The project's own lifecycle stage — distinct from `StatusBadge`, which renders a project's custom issue-workflow statuses. */
export function ProjectLifecycleStatusBadge({ status }: ProjectLifecycleStatusBadgeProps) {
  return <Tag color={COLORS[status]}>{LABELS[status]}</Tag>;
}
