import { env } from '@/constants/env.constants';

/**
 * Locally-stored avatars come back as backend-relative paths
 * (/uploads/avatars/…); Cloudinary URLs are already absolute. Both
 * resolve to something an <img src> can load.
 */
export function resolveAvatarUrl(avatarUrl: string | null | undefined): string | undefined {
  if (!avatarUrl) {
    return undefined;
  }
  return avatarUrl.startsWith('http') ? avatarUrl : `${env.backendOrigin}${avatarUrl}`;
}
