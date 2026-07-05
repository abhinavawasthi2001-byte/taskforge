'use client';

import { Tag } from '@/components/ui/Tag';
import type { ProjectHealth } from '@/types/project.types';

const LABELS: Record<ProjectHealth, string> = {
  on_track: 'On Track',
  at_risk: 'At Risk',
  off_track: 'Off Track',
};

const COLORS: Record<ProjectHealth, string> = {
  on_track: 'success',
  at_risk: 'warning',
  off_track: 'error',
};

interface ProjectHealthBadgeProps {
  health: ProjectHealth;
}

/** Heuristic indicator — see project.service.ts#computeHealth for what drives it until Phase 5's issue data can. */
export function ProjectHealthBadge({ health }: ProjectHealthBadgeProps) {
  return <Tag color={COLORS[health]}>{LABELS[health]}</Tag>;
}
