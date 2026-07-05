import type { Request, Response } from 'express';

import type { RequestContext } from '@/interfaces/auth.interface';
import { authService } from '@/services/auth.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';
import {
  REFRESH_COOKIE_NAME,
  clearRefreshCookie,
  setRefreshCookie,
} from '@/utils/refreshCookie.util';

function getRequestContext(req: Request): RequestContext {
  return {
    ipAddress: req.ip ?? '',
    userAgent: req.headers['user-agent'] ?? '',
  };
}

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

/** POST /api/auth/register */
export async function register(req: Request, res: Response): Promise<void> {
  const user = await authService.register(req.body);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Account created. Check your email to verify your address.',
    data: { user },
  });
}

/** POST /api/auth/login */
export async function login(req: Request, res: Response): Promise<void> {
  const { identifier, password, rememberMe } = req.body;
  const result = await authService.login(
    { identifier, password, rememberMe },
    getRequestContext(req),
  );

  setRefreshCookie(res, result.refreshToken, rememberMe);
  sendSuccess(res, {
    message: 'Signed in successfully',
    data: { user: result.user, accessToken: result.accessToken },
  });
}

/** POST /api/auth/refresh — reads the httpOnly cookie, rotates it. */
export async function refresh(req: Request, res: Response): Promise<void> {
  const rawToken: string | undefined = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawToken) {
    throw new ApiError(401, 'Session expired, please sign in again');
  }

  const result = await authService.refresh(rawToken);

  setRefreshCookie(res, result.refreshToken, true);
  sendSuccess(res, {
    message: 'Token refreshed',
    data: { user: result.user, accessToken: result.accessToken },
  });
}

/** POST /api/auth/logout */
export async function logout(req: Request, res: Response): Promise<void> {
  await authService.logout(req.cookies?.[REFRESH_COOKIE_NAME]);
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Signed out' });
}

/** POST /api/auth/logout-all (authenticated) */
export async function logoutAll(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await authService.logoutAll(auth.userId);
  clearRefreshCookie(res);
  sendSuccess(res, { message: 'Signed out on all devices' });
}

/** POST /api/auth/verify-email */
export async function verifyEmail(req: Request, res: Response): Promise<void> {
  await authService.verifyEmail(req.body.token);
  sendSuccess(res, { message: 'Email verified. You can sign in now.' });
}

/** POST /api/auth/resend-verification */
export async function resendVerification(req: Request, res: Response): Promise<void> {
  await authService.resendVerification(req.body.email);
  sendSuccess(res, { message: 'If that email needs verification, a new link is on its way.' });
}

/** POST /api/auth/forgot-password */
export async function forgotPassword(req: Request, res: Response): Promise<void> {
  await authService.forgotPassword(req.body.email);
  sendSuccess(res, { message: 'If an account exists for that email, a reset link is on its way.' });
}

/** POST /api/auth/reset-password */
export async function resetPassword(req: Request, res: Response): Promise<void> {
  await authService.resetPassword(req.body.token, req.body.password);
  sendSuccess(res, { message: 'Password reset. Sign in with your new password.' });
}
