'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { MemberStatus } from '@/types/workspace.types';

interface MemberStatusBadgeProps {
  status: MemberStatus;
}

export function MemberStatusBadge({ status }: MemberStatusBadgeProps) {
  return (
    <SoftPill color={status === 'active' ? 'success' : 'danger'}>
      {status === 'active' ? 'Active' : 'Suspended'}
    </SoftPill>
  );
}
