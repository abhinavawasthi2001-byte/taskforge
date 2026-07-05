'use client';

import { Avatar } from '@/components/ui/Avatar';
import type { Workspace } from '@/types/workspace.types';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

interface WorkspaceAvatarProps {
  workspace: Pick<Workspace, 'name' | 'logoUrl' | 'colorTheme'>;
  size?: number;
}

/** Square avatar showing the workspace's logo, or its initial on a color-themed background. */
export function WorkspaceAvatar({ workspace, size = 40 }: WorkspaceAvatarProps) {
  return (
    <Avatar
      shape="square"
      size={size}
      src={resolveAvatarUrl(workspace.logoUrl)}
      style={{
        backgroundColor: workspace.colorTheme || 'var(--tf-color-primary)',
        borderRadius: 10,
        flexShrink: 0,
        fontWeight: 600,
      }}
    >
      {workspace.name.charAt(0).toUpperCase()}
    </Avatar>
  );
}
