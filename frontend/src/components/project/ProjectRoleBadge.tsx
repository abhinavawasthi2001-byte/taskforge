'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { ProjectRole } from '@/types/project.types';

const ROLE_LABELS: Record<ProjectRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  developer: 'Developer',
  qa: 'QA',
  reporter: 'Reporter',
  guest: 'Guest',
};

const ROLE_TONE: Record<ProjectRole, SemanticTone> = {
  owner: 'warning',
  manager: 'purple',
  developer: 'info',
  qa: 'info',
  reporter: 'success',
  guest: 'default',
};

interface ProjectRoleBadgeProps {
  role: ProjectRole | null;
}

/** Renders `null` (an implicit viewer with no explicit ProjectMember row) as a plain "Viewer" pill. */
export function ProjectRoleBadge({ role }: ProjectRoleBadgeProps) {
  if (!role) {
    return <SoftPill color="default">Viewer</SoftPill>;
  }
  return <SoftPill color={ROLE_TONE[role]}>{ROLE_LABELS[role]}</SoftPill>;
}
