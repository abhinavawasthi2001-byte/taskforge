'use client';

import { Select as AntSelect, type SelectProps } from 'antd';

export type { SelectProps };

export function Select<TValue = string>(props: SelectProps<TValue>) {
  return <AntSelect<TValue> {...props} />;
}
