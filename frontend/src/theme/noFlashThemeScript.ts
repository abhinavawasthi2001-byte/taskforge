import { THEME_STORAGE_KEY } from '@/theme/themeStorage.constants';

/**
 * Inlined into the document `<head>` and run before hydration so the
 * `data-theme` attribute — which drives our CSS-variable design system —
 * is correct on first paint, instead of flashing light before the
 * stored/system preference is read on the client.
 */
export const noFlashThemeScript = `(function () {
  try {
    var key = ${JSON.stringify(THEME_STORAGE_KEY)};
    var stored = localStorage.getItem(key);
    var mode = stored || 'system';
    var resolved = mode === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : mode;
    document.documentElement.setAttribute('data-theme', resolved);
  } catch (e) {}
})();`;
