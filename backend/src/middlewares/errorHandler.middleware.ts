import type { NextFunction, Request, Response } from 'express';

import { isProduction } from '@/config/env.config';
import { ApiError } from '@/utils/ApiError.util';
import { sendError } from '@/utils/apiResponse.util';
import { logger } from '@/utils/logger.util';

/**
 * Single place where every error thrown or forwarded via `next(error)`
 * across the app is turned into a consistent JSON response. Must be
 * mounted last, after all routes and `notFoundHandler`.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ApiError) {
    sendError(res, { statusCode: error.statusCode, message: error.message, errors: error.errors });
    return;
  }

  const message = error instanceof Error ? error.message : 'Internal Server Error';
  logger.error('Unhandled error', error);

  sendError(res, {
    statusCode: 500,
    message: isProduction ? 'Internal Server Error' : message,
  });
}
