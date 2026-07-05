import type { Response } from 'express';

import { env, isProduction } from '@/config/env.config';

export const REFRESH_COOKIE_NAME = 'tf_refresh';

/**
 * The refresh token travels ONLY in this httpOnly cookie — never in a
 * JSON body or localStorage — so XSS cannot read it. Scoped to
 * /api/auth so it isn't attached to every API request, and SameSite=Lax
 * so cross-site POSTs can't send it (CSRF baseline).
 *
 * `rememberMe=false` omits Max-Age, making it a session cookie that dies
 * with the browser; the server-side record still expires on schedule.
 */
export function setRefreshCookie(res: Response, token: string, rememberMe: boolean): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/auth',
    ...(rememberMe ? { maxAge: env.jwtRefreshTtlSeconds * 1000 } : {}),
  });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/auth',
  });
}
