'use client';

import { Dropdown as AntDropdown, type DropdownProps } from 'antd';

export type { DropdownProps };

/** Thin wrapper around antd's Dropdown — see `components/ui/` doc comment in frontend/CLAUDE.md. */
export function Dropdown(props: DropdownProps) {
  return <AntDropdown {...props} />;
}
