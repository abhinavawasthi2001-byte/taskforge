'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { SprintStatus } from '@/types/sprint.types';

const STATUS_LABEL: Record<SprintStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const STATUS_TONE: Record<SprintStatus, SemanticTone> = {
  planning: 'default',
  active: 'info',
  completed: 'success',
  cancelled: 'danger',
};

export function SprintStatusBadge({ status }: { status: SprintStatus }) {
  return <SoftPill color={STATUS_TONE[status]}>{STATUS_LABEL[status]}</SoftPill>;
}
