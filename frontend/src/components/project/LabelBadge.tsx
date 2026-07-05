'use client';

import { Tag } from '@/components/ui/Tag';
import type { ProjectLabel } from '@/types/project.types';

interface LabelBadgeProps {
  label: Pick<ProjectLabel, 'name' | 'color'>;
}

export function LabelBadge({ label }: LabelBadgeProps) {
  return (
    <Tag color={label.color} style={{ borderRadius: 999 }}>
      {label.name}
    </Tag>
  );
}
