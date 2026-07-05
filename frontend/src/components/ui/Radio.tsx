'use client';

import { Radio as AntRadio, type RadioProps, type GetProps } from 'antd';

export type { RadioProps };
export type RadioGroupProps = GetProps<typeof AntRadio.Group>;

export function Radio(props: RadioProps) {
  return <AntRadio {...props} />;
}

export function RadioGroup(props: RadioGroupProps) {
  return <AntRadio.Group {...props} />;
}
