'use client';

import { Avatar } from '@/components/ui/Avatar';
import type { Project } from '@/types/project.types';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface ProjectAvatarProps {
  project: Pick<Project, 'name' | 'iconUrl' | 'colorTheme'>;
  size?: number;
}

/** Square avatar showing the project's icon, or a DiceBear "initials" avatar (seeded on its name, tinted with its own `colorTheme`) when there's no uploaded icon — same pattern as WorkspaceAvatar. */
export function ProjectAvatar({ project, size = 40 }: ProjectAvatarProps) {
  const { src, isFallback } = resolveAvatarSrc(project.iconUrl, project.name, 'initials', project.colorTheme);

  return (
    <Avatar
      shape="square"
      size={size}
      src={src}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: isFallback ? DICEBEAR_FALLBACK_BORDER : undefined,
        flexShrink: 0,
      }}
    />
  );
}
