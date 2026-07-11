import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

const DICEBEAR_BASE_URL = 'https://api.dicebear.com/9.x';

export type DiceBearStyle = 'initials' | 'shapes';

/**
 * DiceBear's generated images fill the whole avatar with a flat background
 * color, which reads fine on its own but blends into the page on a
 * similarly-light surface — a thin border gives it a defined edge the way
 * a real photo's own contrast already provides. Only applied when
 * `resolveAvatarSrc` reports `isFallback: true`, never on a real upload.
 */
export const DICEBEAR_FALLBACK_BORDER = '1px solid var(--tf-color-border)';

/**
 * Deterministic fallback avatar via DiceBear (https://www.dicebear.com/) —
 * the same seed always renders the same image, so a user/project/
 * workspace's fallback avatar stays stable across renders and reloads
 * instead of, say, a color picked at random per mount. Used only when
 * there's no real uploaded photo/logo/icon — `resolveAvatarUrl.util.ts`
 * still resolves an actual upload, and wins whenever one exists.
 *
 * `backgroundColor` (hex, with or without the leading `#`) plumbs through
 * a workspace/project's own `colorTheme` so its customized accent color
 * carries into the generated avatar instead of being lost to DiceBear's
 * own default palette.
 */
export function getDiceBearAvatarUrl(
  seed: string,
  style: DiceBearStyle,
  backgroundColor?: string,
): string {
  const params = new URLSearchParams({ seed });
  if (backgroundColor) {
    params.set('backgroundColor', backgroundColor.replace('#', ''));
  }
  return `${DICEBEAR_BASE_URL}/${style}/svg?${params.toString()}`;
}

export interface AvatarSrcResult {
  src: string;
  /** True when there's no real uploaded photo/logo/icon and `src` is a generated DiceBear image. */
  isFallback: boolean;
}

/**
 * The one place every avatar-rendering component resolves "real upload, or
 * DiceBear fallback" — combines `resolveAvatarUrl` (an actual upload always
 * wins) with `getDiceBearAvatarUrl`, and reports which one won so callers
 * can add `DICEBEAR_FALLBACK_BORDER` only on the generated image.
 */
export function resolveAvatarSrc(
  uploadedUrl: string | null | undefined,
  seed: string,
  style: DiceBearStyle,
  backgroundColor?: string,
): AvatarSrcResult {
  const real = resolveAvatarUrl(uploadedUrl);
  if (real) {
    return { src: real, isFallback: false };
  }
  return { src: getDiceBearAvatarUrl(seed, style, backgroundColor), isFallback: true };
}
