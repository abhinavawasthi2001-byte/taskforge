'use client';

import { Tag } from '@/components/ui/Tag';
import type { ReleaseStatus } from '@/types/release.types';

const STATUS_LABEL: Record<ReleaseStatus, string> = {
  upcoming: 'Upcoming',
  released: 'Released',
  cancelled: 'Cancelled',
};

const STATUS_COLOR: Record<ReleaseStatus, string> = {
  upcoming: 'blue',
  released: 'green',
  cancelled: 'red',
};

export function ReleaseStatusBadge({ status }: { status: ReleaseStatus }) {
  return <Tag color={STATUS_COLOR[status]}>{STATUS_LABEL[status]}</Tag>;
}
