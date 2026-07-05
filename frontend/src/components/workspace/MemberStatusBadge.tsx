'use client';

import { Tag } from '@/components/ui/Tag';
import type { MemberStatus } from '@/types/workspace.types';

interface MemberStatusBadgeProps {
  status: MemberStatus;
}

export function MemberStatusBadge({ status }: MemberStatusBadgeProps) {
  return (
    <Tag color={status === 'active' ? 'success' : 'error'}>
      {status === 'active' ? 'Active' : 'Suspended'}
    </Tag>
  );
}
