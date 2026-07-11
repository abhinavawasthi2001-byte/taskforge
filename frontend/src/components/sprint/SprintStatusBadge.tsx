'use client';

import { Tag } from '@/components/ui/Tag';
import type { SprintStatus } from '@/types/sprint.types';

const STATUS_LABEL: Record<SprintStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_COLOR: Record<SprintStatus, string> = {
  planning: 'default',
  active: 'blue',
  completed: 'green',
  cancelled: 'red',
};

export function SprintStatusBadge({ status }: { status: SprintStatus }) {
  return <Tag color={STATUS_COLOR[status]}>{STATUS_LABEL[status]}</Tag>;
}
