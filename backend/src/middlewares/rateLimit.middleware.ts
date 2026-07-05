import { rateLimit } from 'express-rate-limit';

import { sendError } from '@/utils/apiResponse.util';

const rateLimitHandler: Parameters<typeof rateLimit>[0] = {
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, res) => {
    sendError(res, { statusCode: 429, message: 'Too many requests, please try again later' });
  },
};

/** Broad safety net for the whole /api surface. */
export const apiRateLimiter = rateLimit({
  ...rateLimitHandler,
  windowMs: 15 * 60 * 1000,
  limit: 300,
});

/** Strict limit on credential endpoints (login/register/refresh). */
export const authRateLimiter = rateLimit({
  ...rateLimitHandler,
  windowMs: 15 * 60 * 1000,
  limit: 20,
});

/** Very strict limit on email-sending endpoints to stop mail-bombing. */
export const emailRateLimiter = rateLimit({
  ...rateLimitHandler,
  windowMs: 60 * 60 * 1000,
  limit: 5,
});
