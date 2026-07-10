'use client';

import { Select as AntSelect, type SelectProps } from 'antd';
import { ChevronDown } from 'lucide-react';

export type { SelectProps };

export function Select<TValue = string>({ suffixIcon, ...props }: SelectProps<TValue>) {
  return <AntSelect<TValue> suffixIcon={suffixIcon ?? <ChevronDown size={14} />} {...props} />;
}
