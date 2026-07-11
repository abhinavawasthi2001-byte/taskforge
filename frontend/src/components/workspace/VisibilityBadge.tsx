'use client';

import { Globe, Lock } from 'lucide-react';

import { SoftPill } from '@/components/ui/SoftPill';
import type { WorkspaceVisibility } from '@/types/workspace.types';

interface VisibilityBadgeProps {
  visibility: WorkspaceVisibility;
}

export function VisibilityBadge({ visibility }: VisibilityBadgeProps) {
  const isPublic = visibility === 'public';

  return (
    <SoftPill icon={isPublic ? <Globe size={12} /> : <Lock size={12} />} color={isPublic ? 'info' : 'default'}>
      {isPublic ? 'Public' : 'Private'}
    </SoftPill>
  );
}
