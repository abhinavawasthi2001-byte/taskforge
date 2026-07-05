import crypto from 'node:crypto';

import { env } from '@/config/env.config';

/**
 * Opaque single-purpose tokens (refresh, email verification, password
 * reset). Deliberately NOT JWTs: they are random values whose only power
 * is matching a hashed DB record, which makes revocation and single-use
 * semantics trivial.
 */
export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString('hex');
}

/**
 * HMAC (keyed) rather than a bare SHA-256 so a leaked database alone —
 * without the server secret — can't be checked against candidate tokens.
 */
export function hashToken(token: string): string {
  return crypto.createHmac('sha256', env.jwtRefreshSecret).update(token).digest('hex');
}
