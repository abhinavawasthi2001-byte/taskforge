import type { Request, Response } from 'express';

import { userService } from '@/services/user.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

/** GET /api/auth/me */
export async function getMe(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const user = await userService.getProfile(auth.userId);
  sendSuccess(res, { message: 'Profile fetched', data: { user } });
}

/** PATCH /api/auth/profile */
export async function updateProfile(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const user = await userService.updateProfile(auth.userId, req.body);
  sendSuccess(res, { message: 'Profile updated', data: { user } });
}

/** PATCH /api/auth/password */
export async function changePassword(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await userService.changePassword(auth.userId, auth.sessionId, req.body);
  sendSuccess(res, { message: 'Password changed' });
}

/** POST /api/auth/avatar */
export async function uploadAvatar(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);

  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const user = await userService.uploadAvatar(auth.userId, {
    buffer: req.file.buffer,
    mimetype: req.file.mimetype,
  });
  sendSuccess(res, { message: 'Avatar updated', data: { user } });
}

/** DELETE /api/auth/avatar */
export async function deleteAvatar(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const user = await userService.deleteAvatar(auth.userId);
  sendSuccess(res, { message: 'Avatar removed', data: { user } });
}

/** GET /api/auth/sessions */
export async function listSessions(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const sessions = await userService.listSessions(auth.userId, auth.sessionId);
  sendSuccess(res, { message: 'Active sessions fetched', data: { sessions } });
}

/** DELETE /api/auth/sessions/:id */
export async function revokeSession(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  await userService.revokeSession(auth.userId, auth.sessionId, req.params.id as string);
  sendSuccess(res, { message: 'Session logged out' });
}
