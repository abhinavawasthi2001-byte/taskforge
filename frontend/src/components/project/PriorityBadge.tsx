'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { ProjectPriority } from '@/types/project.types';

interface PriorityBadgeProps {
  priority: Pick<ProjectPriority, 'name' | 'color'>;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return <SoftPill color={priority.color}>{priority.name}</SoftPill>;
}
