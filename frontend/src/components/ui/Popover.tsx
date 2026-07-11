'use client';

import { Popover as AntPopover, type PopoverProps } from 'antd';

export type { PopoverProps };

/** Thin wrapper around antd's Popover — see `components/ui/` doc comment in frontend/CLAUDE.md. */
export function Popover(props: PopoverProps) {
  return <AntPopover {...props} />;
}
