'use client';

import { Segmented as AntSegmented, type SegmentedProps } from 'antd';

export type { SegmentedProps };

export function Segmented<TValue extends string | number = string>(
  props: SegmentedProps<TValue>,
) {
  return <AntSegmented<TValue> {...props} />;
}
