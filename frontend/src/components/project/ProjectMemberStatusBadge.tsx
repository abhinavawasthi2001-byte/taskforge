'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { ProjectMemberStatus } from '@/types/project.types';

interface ProjectMemberStatusBadgeProps {
  status: ProjectMemberStatus;
}

export function ProjectMemberStatusBadge({ status }: ProjectMemberStatusBadgeProps) {
  return (
    <SoftPill color={status === 'active' ? 'success' : 'danger'}>
      {status === 'active' ? 'Active' : 'Suspended'}
    </SoftPill>
  );
}
