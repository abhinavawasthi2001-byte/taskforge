/**
 * The JS-side mirror of `styles/variables.css`'s `--tf-space-*`/
 * `--tf-radius-*` scale. CSS custom properties can't be consumed by Ant
 * Design component PROPS (`<Flex gap={n}>`, `Table`'s `size`, an inline
 * `style={{ borderRadius: n }}`) — those need a plain JS number — which is
 * exactly why so much of the app's spacing ended up as off-scale raw
 * numbers instead of the CSS scale: there was no JS-side equivalent to
 * reach for. `SPACING`/`RADIUS` are that equivalent. Keep both objects in
 * numeric lock-step with `variables.css` — this file doesn't replace the
 * CSS variables (pure-CSS contexts still use `var(--tf-space-4)` etc.),
 * it's the same scale, reachable from TypeScript.
 */
export const SPACING = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
} as const;

export type SpacingKey = keyof typeof SPACING;

export const RADIUS = {
  /** Buttons, inputs, selects, small chips — matches `THEME_TOKENS.borderRadius`. */
  control: 4,
  /** Cards, avatars, icon badges, board/summary tiles — matches `THEME_TOKENS.cardBorderRadius`. The single replacement for the repeated, never-tokenized `borderRadius: 10` this app's summary/avatar components used to hardcode independently. */
  card: 8,
  /** Modals, drawers — matches `THEME_TOKENS.modalBorderRadius`. */
  modal: 8,
  /** Fully-rounded pills/tags. */
  pill: 999,
} as const;

export type RadiusKey = keyof typeof RADIUS;
