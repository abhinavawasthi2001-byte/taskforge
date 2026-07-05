'use client';

import { Tooltip as AntTooltip, type TooltipProps } from 'antd';

export type { TooltipProps };

export function Tooltip(props: TooltipProps) {
  return <AntTooltip {...props} />;
}
