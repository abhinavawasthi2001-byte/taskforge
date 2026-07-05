'use client';

import { Tag } from '@/components/ui/Tag';
import type { WorkspaceRole } from '@/types/workspace.types';

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  project_manager: 'Project Manager',
  developer: 'Developer',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_COLORS: Record<WorkspaceRole, string> = {
  owner: 'gold',
  admin: 'purple',
  project_manager: 'blue',
  developer: 'green',
  reporter: 'cyan',
  guest: 'default',
};

interface RoleBadgeProps {
  role: WorkspaceRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  return <Tag color={ROLE_COLORS[role]}>{ROLE_LABELS[role]}</Tag>;
}
