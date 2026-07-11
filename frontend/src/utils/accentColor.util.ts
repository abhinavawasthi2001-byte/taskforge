import type { AccentColor } from '@/types/dashboard.types';
import { getBadgeTone } from '@/utils/badgeTone.util';

export interface AccentColorTokens {
  /** Solid accent color — icon glyphs, dots, trend text. */
  color: string;
  /** Light tinted background — icon badge backgrounds. */
  soft: string;
}

/**
 * Thin adapter over `badgeTone.util.ts#getBadgeTone` — `AccentColor` is
 * exactly `SemanticTone` minus `'default'`, and `{color, soft}` here maps
 * 1:1 onto `{text, background}` there. Kept as its own function (rather
 * than inlining `getBadgeTone` at every dashboard-card call site) only
 * because `{color, soft}` is the established prop shape 6 dashboard
 * components already destructure; the actual tone values now come from
 * ONE place instead of two independently-maintained semantic color maps.
 */
export function getAccentColorTokens(accent: AccentColor): AccentColorTokens {
  const tone = getBadgeTone(accent);
  return { color: tone.text, soft: tone.background };
}
