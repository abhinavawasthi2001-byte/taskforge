'use client';

import { Input, type GetProps } from 'antd';

export type PasswordInputProps = GetProps<typeof Input.Password>;

export function PasswordInput(props: PasswordInputProps) {
  return <Input.Password {...props} />;
}
