'use client';

import type { CSSProperties, ReactNode } from 'react';

import { getBadgeTone } from '@/utils/badgeTone.util';

export interface SoftPillProps {
  /** A semantic tone name (`'primary'`, `'danger'`, ...) or a hex color — see `getBadgeTone`. */
  color?: string | null;
  icon?: ReactNode;
  children: ReactNode;
  style?: CSSProperties;
}

/**
 * The one soft-tinted pill/badge look every status/priority/role/label
 * chip in the app renders through — background/border/text all derived
 * from a single color input via `getBadgeTone`, so a label with an
 * arbitrary hex and a role with a semantic tone name look like they
 * belong to the same component family instead of two independently
 * styled ones (antd's raw `Tag` is still used directly for plain,
 * colorless tags — this is specifically for a COLOR-carrying badge).
 */
export function SoftPill({ color, icon, children, style }: SoftPillProps) {
  const tone = getBadgeTone(color);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '1px 10px',
        borderRadius: 'var(--tf-radius-pill)',
        background: tone.background,
        border: `1px solid ${tone.border}`,
        color: tone.text,
        fontSize: 12,
        fontWeight: 500,
        lineHeight: '20px',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {icon}
      {children}
    </span>
  );
}
