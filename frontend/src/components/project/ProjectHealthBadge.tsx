'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { ProjectHealth } from '@/types/project.types';

const LABELS: Record<ProjectHealth, string> = {
  on_track: 'On Track',
  at_risk: 'At Risk',
  off_track: 'Off Track',
};

const TONE: Record<ProjectHealth, SemanticTone> = {
  on_track: 'success',
  at_risk: 'warning',
  off_track: 'danger',
};

interface ProjectHealthBadgeProps {
  health: ProjectHealth;
}

/** Heuristic indicator — see project.service.ts#computeHealth for what drives it until Phase 5's issue data can. */
export function ProjectHealthBadge({ health }: ProjectHealthBadgeProps) {
  return <SoftPill color={TONE[health]}>{LABELS[health]}</SoftPill>;
}
