'use client';

import { Select as AntSelect, type SelectProps } from 'antd';
import { ChevronDown } from 'lucide-react';

export type MultiSelectProps<TValue = string> = Omit<SelectProps<TValue[]>, 'mode'>;

/**
 * Select locked into multi-value mode, so callers can't accidentally
 * render a single-select where a MultiSelect was intended.
 */
export function MultiSelect<TValue = string>({ suffixIcon, ...props }: MultiSelectProps<TValue>) {
  return (
    <AntSelect<TValue[]> mode="multiple" suffixIcon={suffixIcon ?? <ChevronDown size={14} />} {...props} />
  );
}
