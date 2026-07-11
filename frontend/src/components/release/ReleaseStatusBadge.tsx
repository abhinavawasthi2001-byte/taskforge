'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { ReleaseStatus } from '@/types/release.types';

const STATUS_LABEL: Record<ReleaseStatus, string> = {
  upcoming: 'Upcoming',
  released: 'Released',
  cancelled: 'Cancelled',
};

const STATUS_TONE: Record<ReleaseStatus, SemanticTone> = {
  upcoming: 'info',
  released: 'success',
  cancelled: 'danger',
};

export function ReleaseStatusBadge({ status }: { status: ReleaseStatus }) {
  return <SoftPill color={STATUS_TONE[status]}>{STATUS_LABEL[status]}</SoftPill>;
}
