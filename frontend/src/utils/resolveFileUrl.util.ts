import { env } from '@/constants/env.constants';

/**
 * Locally-stored uploads (attachments, pasted editor images) come back
 * as backend-relative paths (/uploads/…); Cloudinary URLs are already
 * absolute. Both resolve to something an <img src>/<a href> can load.
 * Same resolution rule as `resolveAvatarUrl.util.ts`, split out because
 * this one's argument is never nullable (a saved attachment always has
 * a URL, unlike an optional avatar).
 */
export function resolveFileUrl(url: string): string {
  return url.startsWith('http') ? url : `${env.backendOrigin}${url}`;
}
