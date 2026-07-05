'use client';

import { Tag } from '@/components/ui/Tag';
import type { InvitationStatus } from '@/types/workspace.types';

const STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

const STATUS_COLORS: Record<InvitationStatus, string> = {
  pending: 'processing',
  accepted: 'success',
  rejected: 'error',
  cancelled: 'default',
  expired: 'warning',
};

interface InvitationStatusBadgeProps {
  status: InvitationStatus;
}

export function InvitationStatusBadge({ status }: InvitationStatusBadgeProps) {
  return <Tag color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Tag>;
}
