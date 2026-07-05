import type { Request, Response } from 'express';

import { sendError } from '@/utils/apiResponse.util';

/**
 * Catches any request that didn't match a registered route.
 * Must be mounted after all routes and before the error handler.
 */
export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, { statusCode: 404, message: `Route not found: ${req.method} ${req.originalUrl}` });
}
