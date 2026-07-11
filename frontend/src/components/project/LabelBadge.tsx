'use client';

import { SoftPill } from '@/components/ui/SoftPill';
import type { ProjectLabel } from '@/types/project.types';

interface LabelBadgeProps {
  label: Pick<ProjectLabel, 'name' | 'color'>;
}

export function LabelBadge({ label }: LabelBadgeProps) {
  return <SoftPill color={label.color}>{label.name}</SoftPill>;
}
