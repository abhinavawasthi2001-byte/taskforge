'use client';

import { Tag } from '@/components/ui/Tag';
import type { ProjectRole } from '@/types/project.types';

const ROLE_LABELS: Record<ProjectRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  developer: 'Developer',
  qa: 'QA',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_COLORS: Record<ProjectRole, string> = {
  owner: 'gold',
  manager: 'purple',
  developer: 'blue',
  qa: 'cyan',
  reporter: 'green',
  guest: 'default',
};

interface ProjectRoleBadgeProps {
  role: ProjectRole | null;
}

/** Renders `null` (an implicit viewer with no explicit ProjectMember row) as a plain "Viewer" tag. */
export function ProjectRoleBadge({ role }: ProjectRoleBadgeProps) {
  if (!role) {
    return <Tag>Viewer</Tag>;
  }
  return <Tag color={ROLE_COLORS[role]}>{ROLE_LABELS[role]}</Tag>;
}
