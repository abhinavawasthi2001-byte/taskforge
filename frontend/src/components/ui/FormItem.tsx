'use client';

import { Form } from 'antd';
import type { ReactNode } from 'react';

export interface FormItemProps {
  label?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Bridges React Hook Form's field state into an Ant Design `Form.Item`.
 * Pair with RHF's `Controller`:
 *
 * ```tsx
 * <Controller
 *   control={control}
 *   name="email"
 *   render={({ field, fieldState }) => (
 *     <FormItem label="Email" error={fieldState.error?.message} required>
 *       <Input {...field} />
 *     </FormItem>
 *   )}
 * />
 * ```
 */
export function FormItem({ label, error, required, className, children }: FormItemProps) {
  return (
    <Form.Item
      layout="vertical"
      label={label}
      required={required}
      validateStatus={error ? 'error' : undefined}
      help={error}
      className={className}
    >
      {children}
    </Form.Item>
  );
}
