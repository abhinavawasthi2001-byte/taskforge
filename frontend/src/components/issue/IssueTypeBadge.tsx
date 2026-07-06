'use client';

import { Tag } from '@/components/ui/Tag';
import type { IssueType } from '@/types/project.types';
import {
  CheckSquare,
  Bug,
  Bookmark,
  Target,
  CornerDownRight,
  Zap,
  ArrowUpCircle,
  Search,
  Flame,
  Star,
  LifeBuoy,
} from 'lucide-react';

interface IssueTypeBadgeProps {
  type: IssueType;
}

const TYPE_CONFIGS: Record<
  IssueType,
  { label: string; color: string; icon: React.ReactNode }
> = {
  task: { label: 'Task', color: 'blue', icon: <CheckSquare size={12} /> },
  bug: { label: 'Bug', color: 'red', icon: <Bug size={12} /> },
  story: { label: 'Story', color: 'green', icon: <Bookmark size={12} /> },
  epic: { label: 'Epic', color: 'purple', icon: <Target size={12} /> },
  subtask: { label: 'Sub Task', color: 'orange', icon: <CornerDownRight size={12} /> },
  spike: { label: 'Spike', color: 'gold', icon: <Zap size={12} /> },
  improvement: { label: 'Improvement', color: 'cyan', icon: <ArrowUpCircle size={12} /> },
  research: { label: 'Research', color: 'teal', icon: <Search size={12} /> },
  hotfix: { label: 'Hotfix', color: 'volcano', icon: <Flame size={12} /> },
  feature_request: { label: 'Feature Request', color: 'pink', icon: <Star size={12} /> },
  support: { label: 'Support', color: 'geekblue', icon: <LifeBuoy size={12} /> },
};

export function IssueTypeBadge({ type }: IssueTypeBadgeProps) {
  const config = TYPE_CONFIGS[type] || { label: type, color: 'default', icon: null };

  return (
    <Tag
      color={config.color}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '0 6px',
        fontWeight: 500,
        textTransform: 'capitalize',
      }}
    >
      {config.icon}
      {config.label}
    </Tag>
  );
}
