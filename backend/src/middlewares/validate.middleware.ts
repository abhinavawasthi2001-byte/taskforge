import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

import { ApiError } from '@/utils/ApiError.util';

/**
 * Validates and REPLACES `req.body` with the schema's parsed output, so
 * controllers only ever see typed, trimmed, defaulted data. Field errors
 * are forwarded in the standard error envelope's `errors` array.
 */
export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const fieldErrors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new ApiError(422, fieldErrors[0]?.message ?? 'Validation failed', fieldErrors));
      return;
    }

    req.body = result.data;
    next();
  };
}

/**
 * Validates `req.query` and stores the parsed result on
 * `req.validatedQuery` — NOT back onto `req.query`, which Express 5
 * exposes as a getter-only property (assigning to it is a silent no-op,
 * confirmed the same way `sanitize.middleware.ts` documents for the same
 * reason). Controllers read `req.validatedQuery` instead.
 */
export function validateQuery(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const fieldErrors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      next(new ApiError(422, fieldErrors[0]?.message ?? 'Validation failed', fieldErrors));
      return;
    }

    req.validatedQuery = result.data as Record<string, unknown>;
    next();
  };
}
