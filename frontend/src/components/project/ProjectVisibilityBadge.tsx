'use client';

import { Building2, Globe, Lock } from 'lucide-react';
import type { ReactNode } from 'react';

import { Tag } from '@/components/ui/Tag';
import type { ProjectVisibility } from '@/types/project.types';

const CONFIG: Record<ProjectVisibility, { label: string; color: string; icon: ReactNode }> = {
  public: { label: 'Public', color: 'blue', icon: <Globe size={12} /> },
  internal: { label: 'Internal', color: 'purple', icon: <Building2 size={12} /> },
  private: { label: 'Private', color: 'default', icon: <Lock size={12} /> },
};

interface ProjectVisibilityBadgeProps {
  visibility: ProjectVisibility;
}

export function ProjectVisibilityBadge({ visibility }: ProjectVisibilityBadgeProps) {
  const config = CONFIG[visibility];
  return (
    <Tag icon={config.icon} color={config.color}>
      {config.label}
    </Tag>
  );
}
