'use client';

import { Button, type ButtonProps } from 'antd';

export type IconButtonSize = 'small' | 'middle' | 'large';

export interface IconButtonProps extends Omit<ButtonProps, 'size'> {
  size?: IconButtonSize;
}

/**
 * Matches `componentOverrides.config.ts`'s `controlHeight: 38` for
 * Button/Input/Select/DatePicker/InputNumber's default ("middle") size —
 * an icon-only button sitting next to one of those (e.g. the chevron half
 * of a `Space.Compact` split button) has to be the same height or the
 * pair renders visibly mismatched/unjoined.
 */
const HIT_AREA: Record<IconButtonSize, number> = {
  small: 28,
  middle: 38,
  large: 46,
};

/**
 * Icon-only button wrapper — every `<Button type="text" icon={...} />` in the
 * app (dropdown triggers, card overflow menus, close/dismiss controls) ends
 * up a slightly different size because the icon glyph alone doesn't reserve
 * a hit area. This fixes a square hit area per size so every icon-only
 * button in the product lines up and clicks the same, instead of each call
 * site's icon size implicitly deciding the button's footprint.
 */
export function IconButton({ size = 'middle', type = 'text', style, ...rest }: IconButtonProps) {
  const dimension = HIT_AREA[size];
  return (
    <Button
      {...rest}
      type={type}
      size={size}
      style={{
        width: dimension,
        height: dimension,
        padding: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    />
  );
}
