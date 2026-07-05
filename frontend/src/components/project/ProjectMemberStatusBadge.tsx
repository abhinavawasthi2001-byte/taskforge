'use client';

import { Tag } from '@/components/ui/Tag';
import type { ProjectMemberStatus } from '@/types/project.types';

interface ProjectMemberStatusBadgeProps {
  status: ProjectMemberStatus;
}

export function ProjectMemberStatusBadge({ status }: ProjectMemberStatusBadgeProps) {
  return (
    <Tag color={status === 'active' ? 'success' : 'error'}>
      {status === 'active' ? 'Active' : 'Suspended'}
    </Tag>
  );
}
