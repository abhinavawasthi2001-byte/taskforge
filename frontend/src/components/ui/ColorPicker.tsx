'use client';

import { ColorPicker as AntColorPicker, type ColorPickerProps } from 'antd';

export type { ColorPickerProps };

export function ColorPicker(props: ColorPickerProps) {
  return <AntColorPicker {...props} />;
}
