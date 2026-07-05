import type { NextFunction, Request, Response } from 'express';

import { ApiError } from '@/utils/ApiError.util';
import { verifyAccessToken } from '@/utils/jwt.util';

/**
 * Requires a valid Bearer access token and attaches its claims as
 * `req.auth`. Purely stateless — session revocation is enforced at the
 * refresh boundary, which is why access tokens are kept short-lived.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;

  if (!token) {
    next(new ApiError(401, 'Authentication required'));
    return;
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    next(new ApiError(401, 'Invalid or expired access token'));
    return;
  }

  req.auth = { userId: payload.sub, role: payload.role, sessionId: payload.sessionId };
  next();
}
