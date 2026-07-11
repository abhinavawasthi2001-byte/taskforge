'use client';

import { Building2, Globe, Lock } from 'lucide-react';
import type { ReactNode } from 'react';

import { SoftPill } from '@/components/ui/SoftPill';
import type { SemanticTone } from '@/utils/badgeTone.util';
import type { ProjectVisibility } from '@/types/project.types';

const CONFIG: Record<ProjectVisibility, { label: string; tone: SemanticTone; icon: ReactNode }> = {
  public: { label: 'Public', tone: 'info', icon: <Globe size={12} /> },
  internal: { label: 'Internal', tone: 'purple', icon: <Building2 size={12} /> },
  private: { label: 'Private', tone: 'default', icon: <Lock size={12} /> },
};

interface ProjectVisibilityBadgeProps {
  visibility: ProjectVisibility;
}

export function ProjectVisibilityBadge({ visibility }: ProjectVisibilityBadgeProps) {
  const config = CONFIG[visibility];
  return (
    <SoftPill icon={config.icon} color={config.tone}>
      {config.label}
    </SoftPill>
  );
}
