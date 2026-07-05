import type { NextFunction, Request, Response } from 'express';

import type { UserRole } from '@/constants/roles.constants';

/**
 * Signature every controller function implements. Kept as a type alias
 * so async handlers can be wrapped uniformly by `asyncHandler`.
 */
export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

/** Claims attached to `req.auth` by the authenticate middleware. */
export interface RequestAuth {
  userId: string;
  role: UserRole;
  sessionId: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: RequestAuth;
    }
  }
}
