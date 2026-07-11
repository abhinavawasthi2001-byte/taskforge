'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { WorkspaceRole } from '@/types/workspace.types';

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  project_manager: 'Project Manager',
  developer: 'Developer',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_TONE: Record<WorkspaceRole, SemanticTone> = {
  owner: 'warning',
  admin: 'purple',
  project_manager: 'info',
  developer: 'success',
  reporter: 'info',
  guest: 'default',
};

interface RoleBadgeProps {
  role: WorkspaceRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  return <SoftPill color={ROLE_TONE[role]}>{ROLE_LABELS[role]}</SoftPill>;
}
