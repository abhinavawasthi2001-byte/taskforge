import jwt from 'jsonwebtoken';

import { env } from '@/config/env.config';
import type { UserRole } from '@/constants/roles.constants';

/**
 * Claims carried by the short-lived access token. Keep this minimal —
 * anything here is readable by the client and goes stale until refresh.
 */
export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  sessionId: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: env.jwtAccessTtlSeconds });
}

/**
 * Returns the verified payload, or null for anything invalid/expired.
 * Callers translate null into a 401 — no jwt error types leak upward.
 */
export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret);
    if (typeof decoded === 'string') {
      return null;
    }
    return decoded as unknown as AccessTokenPayload;
  } catch {
    return null;
  }
}
