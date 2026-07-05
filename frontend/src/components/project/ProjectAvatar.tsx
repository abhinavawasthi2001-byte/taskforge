'use client';

import { Avatar } from '@/components/ui/Avatar';
import type { Project } from '@/types/project.types';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface ProjectAvatarProps {
  project: Pick<Project, 'name' | 'iconUrl' | 'colorTheme'>;
  size?: number;
}

/** Square avatar showing the project's icon, or its initial on a color-themed background — same pattern as WorkspaceAvatar. */
export function ProjectAvatar({ project, size = 40 }: ProjectAvatarProps) {
  return (
    <Avatar
      shape="square"
      size={size}
      src={resolveAvatarUrl(project.iconUrl)}
      style={{
        backgroundColor: project.colorTheme || 'var(--tf-color-primary)',
        borderRadius: 10,
        flexShrink: 0,
        fontWeight: 600,
      }}
    >
      {project.name.charAt(0).toUpperCase()}
    </Avatar>
  );
}
