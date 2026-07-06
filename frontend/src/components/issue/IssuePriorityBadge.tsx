'use client';

import { PriorityBadge } from '@/components/project/PriorityBadge';
import type { ProjectPriority } from '@/types/project.types';

interface IssuePriorityBadgeProps {
  priority: Pick<ProjectPriority, 'name' | 'color'>;
}

export function IssuePriorityBadge({ priority }: IssuePriorityBadgeProps) {
  return <PriorityBadge priority={priority} />;
}
