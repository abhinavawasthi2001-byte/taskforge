'use client';

import {
  Bug,
  CheckSquare,
  Flag,
  Flame,
  LifeBuoy,
  ListTree,
  Search,
  Sparkles,
  TrendingUp,
  Zap,
  type LucideIcon,
} from 'lucide-react';

import { Tooltip } from '@/components/ui/Tooltip';
import type { IssueType } from '@/types/project.types';

const TYPE_META: Record<IssueType, { label: string; icon: LucideIcon; color: string }> = {
  task: { label: 'Task', icon: CheckSquare, color: '#4f46e5' },
  bug: { label: 'Bug', icon: Bug, color: '#dc2626' },
  story: { label: 'Story', icon: Flag, color: '#16a34a' },
  epic: { label: 'Epic', icon: Flag, color: '#9333ea' },
  subtask: { label: 'Sub Task', icon: ListTree, color: '#0891b2' },
  spike: { label: 'Spike', icon: Zap, color: '#ca8a04' },
  improvement: { label: 'Improvement', icon: TrendingUp, color: '#2563eb' },
  research: { label: 'Research', icon: Search, color: '#7c3aed' },
  hotfix: { label: 'Hotfix', icon: Flame, color: '#ea580c' },
  feature_request: { label: 'Feature Request', icon: Sparkles, color: '#db2777' },
  support: { label: 'Support', icon: LifeBuoy, color: '#0d9488' },
};

interface IssueTypeBadgeProps {
  type: IssueType;
  showLabel?: boolean;
  size?: number;
}

export function IssueTypeBadge({ type, showLabel = true, size = 14 }: IssueTypeBadgeProps) {
  const meta = TYPE_META[type] ?? TYPE_META.task;
  const Icon = meta.icon;

  const icon = <Icon size={size} color={meta.color} style={{ flexShrink: 0 }} />;

  if (!showLabel) {
    return <Tooltip title={meta.label}>{icon}</Tooltip>;
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}>
      {icon}
      {meta.label}
    </span>
  );
}
