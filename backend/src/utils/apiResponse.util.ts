import type { Response } from 'express';

import type { IApiErrorResponse, IApiSuccessResponse } from '@/interfaces/http.interface';

/**
 * Sends a standardized success envelope. Every route that succeeds
 * should respond through this helper instead of calling `res.json` directly.
 */
export function sendSuccess<TData>(
  res: Response,
  { statusCode = 200, message, data }: { statusCode?: number; message: string; data?: TData },
): Response<IApiSuccessResponse<TData>> {
  return res.status(statusCode).json({ success: true, message, data });
}

/**
 * Sends a standardized error envelope. Used directly by the centralized
 * error-handling middleware; controllers should throw `ApiError` instead
 * of calling this themselves.
 */
export function sendError(
  res: Response,
  { statusCode = 500, message, errors }: { statusCode?: number; message: string; errors?: unknown },
): Response<IApiErrorResponse> {
  return res.status(statusCode).json({ success: false, message, errors });
}
