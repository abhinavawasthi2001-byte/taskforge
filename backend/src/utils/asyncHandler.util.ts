import type { NextFunction, Request, Response } from 'express';

import type { AsyncRequestHandler } from '@/types/express.types';

/**
 * Wraps an async controller so a rejected promise is forwarded to
 * `next(error)` instead of crashing the process or hanging the request.
 */
export function asyncHandler(handler: AsyncRequestHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    handler(req, res, next).catch(next);
  };
}
