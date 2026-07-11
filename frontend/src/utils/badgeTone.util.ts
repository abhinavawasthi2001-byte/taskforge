/**
 * ONE tone-derivation function for every badge/pill in the app —
 * replaces two duplicated patterns that had drifted across the codebase:
 *
 * 1. Domain badges (`RoleBadge`, `SprintStatusBadge`, `ReleaseStatusBadge`,
 *    `MemberStatusBadge`, `InvitationStatusBadge`, ...) each hand-rolled
 *    their own `Record<Enum, string>` map of Ant Design's built-in named
 *    colors (`'gold'`, `'cyan'`, `'purple'`, ...) — colors that don't
 *    exist anywhere in this app's actual palette (`styles/variables.css`).
 * 2. Data-driven badges (`LabelBadge`, `StatusBadge`, `PriorityBadge`)
 *    passed an arbitrary hex straight into antd `Tag`'s `color` prop,
 *    which sets a solid background with no automatic text-contrast
 *    handling — a dark label color could render nearly unreadable text.
 *
 * `getBadgeTone` accepts EITHER one of this app's own semantic tone names
 * (mapped to the real `--tf-color-*`/`--tf-color-*-soft` pairs already in
 * `variables.css` — the same pairs `accentColor.util.ts` already used for
 * 6 dashboard stat cards, generalized here rather than duplicated) OR an
 * arbitrary hex color (from `ProjectLabel`/`ProjectStatus`/
 * `ProjectPriority`'s own `color` field), deriving a background/border/
 * text triad with contrast-aware handling for pale hex colors.
 */
export type SemanticTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'default';

export interface BadgeTone {
  background: string;
  border: string;
  text: string;
}

const SEMANTIC_TONE_MAP: Record<SemanticTone, BadgeTone> = {
  primary: {
    background: 'var(--tf-color-primary-soft)',
    border: 'var(--tf-color-primary)',
    text: 'var(--tf-color-primary)',
  },
  success: {
    background: 'var(--tf-color-success-soft)',
    border: 'var(--tf-color-success)',
    text: 'var(--tf-color-success)',
  },
  warning: {
    background: 'var(--tf-color-warning-soft)',
    border: 'var(--tf-color-warning)',
    text: 'var(--tf-color-warning)',
  },
  danger: {
    background: 'var(--tf-color-danger-soft)',
    border: 'var(--tf-color-danger)',
    text: 'var(--tf-color-danger)',
  },
  info: {
    background: 'var(--tf-color-info-soft)',
    border: 'var(--tf-color-info)',
    text: 'var(--tf-color-info)',
  },
  purple: {
    background: 'var(--tf-color-purple-soft)',
    border: 'var(--tf-color-purple)',
    text: 'var(--tf-color-purple)',
  },
  default: {
    background: 'var(--tf-color-bg-subtle)',
    border: 'var(--tf-color-border)',
    text: 'var(--tf-color-text-secondary)',
  },
};

const HEX_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function isHexColor(value: string): boolean {
  return HEX_PATTERN.test(value.trim());
}

function isSemanticTone(value: string): value is SemanticTone {
  return value in SEMANTIC_TONE_MAP;
}

function expandShorthandHex(hex: string): string {
  if (hex.length === 4) {
    return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  return hex;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const full = expandShorthandHex(hex);
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  return { r, g, b };
}

/** Standard WCAG relative luminance (0 = black, 1 = white) — used to detect pale colors that would render illegible text at full opacity. */
function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const channel = (value: number) => {
    const normalized = value / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function mixWithBlack(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const mix = (channel: number) => Math.round(channel * (1 - amount));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

const PALE_LUMINANCE_THRESHOLD = 0.7;

function deriveHexTone(hex: string): BadgeTone {
  const expanded = expandShorthandHex(hex);
  const rgb = hexToRgb(expanded);
  const luminance = relativeLuminance(rgb);
  // A pale color (light yellow, mint, etc.) used as-is for text on its own tinted background would be nearly invisible — darken it toward black for the text. The background/border tints always derive from the TRUE hex (alpha-blended), regardless of paleness.
  const isPale = luminance > PALE_LUMINANCE_THRESHOLD;
  return {
    background: `${expanded}1a`, // ~10% alpha
    border: `${expanded}40`, // ~25% alpha
    text: isPale ? mixWithBlack(expanded, 0.55) : expanded,
  };
}

/** `value` is either a semantic tone name (`'primary'`, `'danger'`, ...) or a hex color string (`'#4f46e5'`). Anything else (including `null`/`undefined`/empty) falls back to the neutral `'default'` tone. */
export function getBadgeTone(value: string | null | undefined): BadgeTone {
  if (!value) return SEMANTIC_TONE_MAP.default;
  const trimmed = value.trim();
  if (isSemanticTone(trimmed)) return SEMANTIC_TONE_MAP[trimmed];
  if (isHexColor(trimmed)) return deriveHexTone(trimmed);
  return SEMANTIC_TONE_MAP.default;
}
