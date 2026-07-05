import { Router } from 'express';

import * as authController from '@/controllers/auth.controller';
import * as userController from '@/controllers/user.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { authRateLimiter, emailRateLimiter } from '@/middlewares/rateLimit.middleware';
import { avatarUpload } from '@/middlewares/upload.middleware';
import { validateBody } from '@/middlewares/validate.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from '@/validators/auth.validators';

const router = Router();

// ── Public (credential/token flows — strict rate limits) ────────────────
router.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  asyncHandler(authController.register),
);
router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  asyncHandler(authController.login),
);
router.post('/refresh', authRateLimiter, asyncHandler(authController.refresh));
router.post('/logout', asyncHandler(authController.logout));
router.post(
  '/verify-email',
  authRateLimiter,
  validateBody(verifyEmailSchema),
  asyncHandler(authController.verifyEmail),
);
router.post(
  '/resend-verification',
  emailRateLimiter,
  validateBody(resendVerificationSchema),
  asyncHandler(authController.resendVerification),
);
router.post(
  '/forgot-password',
  emailRateLimiter,
  validateBody(forgotPasswordSchema),
  asyncHandler(authController.forgotPassword),
);
router.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  asyncHandler(authController.resetPassword),
);

// ── Authenticated ────────────────────────────────────────────────────────
router.post('/logout-all', authenticate, asyncHandler(authController.logoutAll));
router.get('/me', authenticate, asyncHandler(userController.getMe));
router.patch(
  '/profile',
  authenticate,
  validateBody(updateProfileSchema),
  asyncHandler(userController.updateProfile),
);
router.patch(
  '/password',
  authenticate,
  validateBody(changePasswordSchema),
  asyncHandler(userController.changePassword),
);
router.post(
  '/avatar',
  authenticate,
  avatarUpload.single('avatar'),
  asyncHandler(userController.uploadAvatar),
);
router.delete('/avatar', authenticate, asyncHandler(userController.deleteAvatar));
router.get('/sessions', authenticate, asyncHandler(userController.listSessions));
router.delete('/sessions/:id', authenticate, asyncHandler(userController.revokeSession));

export default router;
