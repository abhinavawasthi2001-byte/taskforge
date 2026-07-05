'use client';

import { Tag } from '@/components/ui/Tag';
import type { ProjectPriority } from '@/types/project.types';

interface PriorityBadgeProps {
  priority: Pick<ProjectPriority, 'name' | 'color'>;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return <Tag color={priority.color}>{priority.name}</Tag>;
}
