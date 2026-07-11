/**
 * Brand-level design constants. Changing the look of the whole app —
 * primary color, corner radius, typeface — starts and ends here.
 *
 * Kept in sync by convention with `styles/variables.css`'s
 * `--tf-color-primary`/`--tf-color-danger`/`--tf-color-border`/
 * `--tf-font-family` (CSS can't import a JS module, so Ant Design's tokens
 * and our CSS-variable design system each hold their own copy of these
 * values). `colorBorder` is light-theme-only — see `themes.config.ts`,
 * dark mode keeps Ant Design's own computed dark border instead.
 *
 * `fontFamily` leads with `var(--font-geist-sans)` — the CSS variable
 * `app/layout.tsx` sets via `next/font/google`'s `Geist` loader — falling
 * back to Inter, then the system stack, if that variable is ever
 * unavailable (e.g. a component rendered outside the root layout).
 */
export const THEME_TOKENS = {
  colorPrimary: '#4f46e5',
  colorDanger: '#e64e4e',
  colorBorder: '#e1e7ed',
  borderRadius: 4,
  cardBorderRadius: 8,
  modalBorderRadius: 8,
  fontFamily:
    "var(--font-geist-sans), Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
} as const;
