'use client';

import { Globe, Lock } from 'lucide-react';

import { Tag } from '@/components/ui/Tag';
import type { WorkspaceVisibility } from '@/types/workspace.types';

interface VisibilityBadgeProps {
  visibility: WorkspaceVisibility;
}

export function VisibilityBadge({ visibility }: VisibilityBadgeProps) {
  const isPublic = visibility === 'public';

  return (
    <Tag
      icon={isPublic ? <Globe size={12} /> : <Lock size={12} />}
      color={isPublic ? 'blue' : 'default'}
    >
      {isPublic ? 'Public' : 'Private'}
    </Tag>
  );
}
