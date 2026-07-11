'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { InvitationStatus } from '@/types/workspace.types';

const STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

const STATUS_TONE: Record<InvitationStatus, SemanticTone> = {
  pending: 'info',
  accepted: 'success',
  rejected: 'danger',
  cancelled: 'default',
  expired: 'warning',
};

interface InvitationStatusBadgeProps {
  status: InvitationStatus;
}

export function InvitationStatusBadge({ status }: InvitationStatusBadgeProps) {
  return <SoftPill color={STATUS_TONE[status]}>{STATUS_LABELS[status]}</SoftPill>;
}
