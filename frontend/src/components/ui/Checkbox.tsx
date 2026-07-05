'use client';

import { Checkbox as AntCheckbox, type CheckboxProps, type GetProps } from 'antd';

export type { CheckboxProps };
export type CheckboxGroupProps = GetProps<typeof AntCheckbox.Group>;

export function Checkbox(props: CheckboxProps) {
  return <AntCheckbox {...props} />;
}

export function CheckboxGroup(props: CheckboxGroupProps) {
  return <AntCheckbox.Group {...props} />;
}
