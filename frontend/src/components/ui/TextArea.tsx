'use client';

import { Input, type GetProps } from 'antd';

export type TextAreaProps = GetProps<typeof Input.TextArea>;

export function TextArea(props: TextAreaProps) {
  return <Input.TextArea {...props} />;
}
