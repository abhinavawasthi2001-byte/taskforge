/**
 * Brand-level design constants. Changing the look of the whole app —
 * primary color, corner radius, typeface — starts and ends here.
 *
 * Kept in sync by convention with `styles/variables.css`'s
 * `--tf-color-primary`/`--tf-color-danger`/`--tf-font-family` (CSS can't
 * import a JS module, so Ant Design's tokens and our CSS-variable design
 * system each hold their own copy of these values).
 */
export const THEME_TOKENS = {
  colorPrimary: '#4f46e5',
  colorDanger: '#e64e4e',
  borderRadius: 4,
  cardBorderRadius: 16,
  modalBorderRadius: 8,
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
} as const;
