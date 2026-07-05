'use client';

import { Spin, type SpinProps } from 'antd';

export type SpinnerProps = SpinProps;

/** Inline loading indicator — use inside buttons, cards, or small regions. */
export function Spinner(props: SpinnerProps) {
  return <Spin {...props} />;
}
