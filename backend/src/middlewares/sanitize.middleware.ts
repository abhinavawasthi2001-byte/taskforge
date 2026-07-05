import type { NextFunction, Request, Response } from 'express';

/**
 * Mongo-injection guard: strips object keys beginning with `$` or
 * containing `.` from request bodies, so user input can never smuggle
 * query operators (`$gt`, `$where`, ...) into Mongoose filters.
 *
 * Written in-house because `express-mongo-sanitize` mutates `req.query`,
 * which Express 5 exposes as a getter-only property. Body is the only
 * user-controlled object this API feeds into queries; params are
 * validated by route patterns and query strings are never passed to
 * Mongo unvalidated.
 */
function stripDangerousKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([key]) => !key.startsWith('$') && !key.includes('.'))
        .map(([key, entry]) => [key, stripDangerousKeys(entry)]),
    );
  }

  return value;
}

export function sanitizeRequest(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }
  next();
}
