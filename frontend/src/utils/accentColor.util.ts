import type { AccentColor } from '@/types/dashboard.types';

export interface AccentColorTokens {
  /** Solid accent color — icon glyphs, dots, trend text. */
  color: string;
  /** Light tinted background — icon badge backgrounds. */
  soft: string;
}

const ACCENT_COLOR_MAP: Record<AccentColor, AccentColorTokens> = {
  primary: { color: 'var(--tf-color-primary)', soft: 'var(--tf-color-primary-soft)' },
  info: { color: 'var(--tf-color-info)', soft: 'var(--tf-color-info-soft)' },
  success: { color: 'var(--tf-color-success)', soft: 'var(--tf-color-success-soft)' },
  danger: { color: 'var(--tf-color-danger)', soft: 'var(--tf-color-danger-soft)' },
  warning: { color: 'var(--tf-color-warning)', soft: 'var(--tf-color-warning-soft)' },
  purple: { color: 'var(--tf-color-purple)', soft: 'var(--tf-color-purple-soft)' },
};

export function getAccentColorTokens(accent: AccentColor): AccentColorTokens {
  return ACCENT_COLOR_MAP[accent];
}
