'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { ProjectLifecycleStatus } from '@/types/project.types';

const LABELS: Record<ProjectLifecycleStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  completed: 'Completed',
  archived: 'Archived',
};

const TONE: Record<ProjectLifecycleStatus, SemanticTone> = {
  planning: 'default',
  active: 'success',
  completed: 'info',
  archived: 'warning',
};

interface ProjectLifecycleStatusBadgeProps {
  status: ProjectLifecycleStatus;
}

/** The project's own lifecycle stage — distinct from `StatusBadge`, which renders a project's custom issue-workflow statuses. */
export function ProjectLifecycleStatusBadge({ status }: ProjectLifecycleStatusBadgeProps) {
  return <SoftPill color={TONE[status]}>{LABELS[status]}</SoftPill>;
}
