'use client';

import { Avatar } from '@/components/ui/Avatar';
import type { Workspace } from '@/types/workspace.types';
import { DICEBEAR_FALLBACK_BORDER, resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface WorkspaceAvatarProps {
  workspace: Pick<Workspace, 'name' | 'logoUrl' | 'colorTheme'>;
  size?: number;
}

/** Square avatar showing the workspace's logo, or a DiceBear "shapes" avatar (seeded on its name, tinted with its own `colorTheme`) when there's no uploaded logo. */
export function WorkspaceAvatar({ workspace, size = 40 }: WorkspaceAvatarProps) {
  const { src, isFallback } = resolveAvatarSrc(workspace.logoUrl, workspace.name, 'shapes', workspace.colorTheme);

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
