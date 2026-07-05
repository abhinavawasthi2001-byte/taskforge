'use client';

import { Avatar as AntAvatar, type AvatarProps } from 'antd';

export type { AvatarProps };

export function Avatar(props: AvatarProps) {
  return <AntAvatar {...props} />;
}
