import type { Types } from 'mongoose';

import { env } from '@/config/env.config';
import type { AuthResultDto, PublicUserDto, RequestContext } from '@/interfaces/auth.interface';
import type { IUser } from '@/models/user.model';
import { sessionRepository } from '@/repositories/session.repository';
import {
  passwordResetTokenRepository,
  refreshTokenRepository,
  verificationTokenRepository,
} from '@/repositories/token.repository';
import { userRepository } from '@/repositories/user.repository';
import { emailService } from '@/services/email.service';
import { ApiError } from '@/utils/ApiError.util';
import { generateOpaqueToken, hashToken } from '@/utils/cryptoToken.util';
import { parseDeviceInfo } from '@/utils/device.util';
import { signAccessToken } from '@/utils/jwt.util';
import { hashPassword, verifyPassword } from '@/utils/password.util';
import { toPublicUser } from '@/utils/userMapper.util';

interface RegisterInput {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
}

interface LoginInput {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

/** Issues a session + refresh/access token pair for a verified login. */
async function issueTokensForUser(user: IUser, context: RequestContext): Promise<AuthResultDto> {
  const device = parseDeviceInfo(context.userAgent);
  const session = await sessionRepository.create({
    userId: user._id,
    browser: device.browser,
    os: device.os,
    ipAddress: context.ipAddress,
    location: 'Unknown',
  });

  const refreshToken = generateOpaqueToken();
  await refreshTokenRepository.create({
    userId: user._id,
    sessionId: session._id,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.jwtRefreshTtlSeconds * 1000),
  });

  const accessToken = signAccessToken({
    sub: user._id.toString(),
    role: user.role,
    sessionId: session._id.toString(),
  });

  return { user: toPublicUser(user), accessToken, refreshToken };
}

async function createAndSendVerification(user: IUser): Promise<void> {
  const token = generateOpaqueToken();
  await verificationTokenRepository.replaceForUser(
    user._id,
    hashToken(token),
    new Date(Date.now() + env.emailVerificationTtlHours * 60 * 60 * 1000),
  );
  await emailService.sendVerificationEmail(user.email, token);
}

export const authService = {
  async register(input: RegisterInput): Promise<PublicUserDto> {
    const [emailTaken, usernameTaken] = await Promise.all([
      userRepository.findByEmail(input.email),
      userRepository.findByUsername(input.username),
    ]);

    if (emailTaken) {
      throw new ApiError(409, 'An account with this email already exists');
    }
    if (usernameTaken) {
      throw new ApiError(409, 'This username is already taken');
    }

    const user = await userRepository.create({
      firstName: input.firstName,
      lastName: input.lastName,
      username: input.username.toLowerCase(),
      email: input.email.toLowerCase(),
      passwordHash: await hashPassword(input.password),
    });

    await createAndSendVerification(user);

    return toPublicUser(user);
  },

  async verifyEmail(token: string): Promise<void> {
    const record = await verificationTokenRepository.findValidByTokenHash(hashToken(token));
    if (!record) {
      throw new ApiError(400, 'Verification link is invalid or has expired');
    }

    await userRepository.updateById(record.userId, { isEmailVerified: true });
    await verificationTokenRepository.deleteForUser(record.userId);
  },

  async resendVerification(email: string): Promise<void> {
    const user = await userRepository.findByEmail(email);

    // Silently succeed for unknown/verified emails — don't leak which
    // addresses have accounts.
    if (!user || user.isEmailVerified) {
      return;
    }

    await createAndSendVerification(user);
  },

  async login(input: LoginInput, context: RequestContext): Promise<AuthResultDto> {
    const user = await userRepository.findForLogin(input.identifier);

    // Same message for wrong identifier and wrong password.
    const invalidCredentials = new ApiError(401, 'Invalid credentials');

    if (!user) {
      throw invalidCredentials;
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000);
      throw new ApiError(
        423,
        `Account locked due to failed login attempts. Try again in ${minutesLeft} minute${minutesLeft === 1 ? '' : 's'}.`,
      );
    }

    const passwordValid = await verifyPassword(input.password, user.passwordHash);

    if (!passwordValid) {
      const attempts = user.failedLoginAttempts + 1;
      const shouldLock = attempts >= env.maxFailedLoginAttempts;

      await userRepository.updateById(user._id, {
        failedLoginAttempts: shouldLock ? 0 : attempts,
        lockedUntil: shouldLock ? new Date(Date.now() + env.accountLockMinutes * 60_000) : null,
      });

      if (shouldLock) {
        throw new ApiError(
          423,
          `Account locked for ${env.accountLockMinutes} minutes due to repeated failed logins.`,
        );
      }
      throw invalidCredentials;
    }

    if (!user.isEmailVerified) {
      throw new ApiError(403, 'Please verify your email before signing in');
    }

    if (user.failedLoginAttempts > 0 || user.lockedUntil) {
      await userRepository.updateById(user._id, { failedLoginAttempts: 0, lockedUntil: null });
    }

    return issueTokensForUser(user, context);
  },

  /**
   * Rotation with reuse detection: every refresh token is single-use. If
   * a token that was already used shows up again, someone replayed it —
   * revoke the whole session so both the attacker's and the victim's
   * copies die.
   */
  async refresh(rawRefreshToken: string): Promise<AuthResultDto> {
    const record = await refreshTokenRepository.findByTokenHash(hashToken(rawRefreshToken));

    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      throw new ApiError(401, 'Session expired, please sign in again');
    }

    if (record.usedAt) {
      await refreshTokenRepository.revokeBySession(record.sessionId);
      await sessionRepository.revoke(record.sessionId);
      throw new ApiError(401, 'Session expired, please sign in again');
    }

    const session = await sessionRepository.findById(record.sessionId);
    if (!session || session.revokedAt) {
      throw new ApiError(401, 'Session expired, please sign in again');
    }

    const user = await userRepository.findById(record.userId);
    if (!user) {
      throw new ApiError(401, 'Session expired, please sign in again');
    }

    const newRefreshToken = generateOpaqueToken();
    const newTokenHash = hashToken(newRefreshToken);

    await refreshTokenRepository.markUsed(record._id, newTokenHash);
    await refreshTokenRepository.create({
      userId: user._id,
      sessionId: session._id,
      tokenHash: newTokenHash,
      expiresAt: new Date(Date.now() + env.jwtRefreshTtlSeconds * 1000),
    });
    await sessionRepository.touch(session._id);

    const accessToken = signAccessToken({
      sub: user._id.toString(),
      role: user.role,
      sessionId: session._id.toString(),
    });

    return { user: toPublicUser(user), accessToken, refreshToken: newRefreshToken };
  },

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    const record = await refreshTokenRepository.findByTokenHash(hashToken(rawRefreshToken));
    if (!record) {
      return;
    }

    await refreshTokenRepository.revokeBySession(record.sessionId);
    await sessionRepository.revoke(record.sessionId);
  },

  async logoutAll(userId: Types.ObjectId | string): Promise<void> {
    await refreshTokenRepository.revokeAllForUser(userId);
    await sessionRepository.revokeAllForUser(userId);
  },

  async forgotPassword(email: string): Promise<void> {
    const user = await userRepository.findByEmail(email);

    // Silent success — never reveal whether the email exists.
    if (!user) {
      return;
    }

    const token = generateOpaqueToken();
    await passwordResetTokenRepository.replaceForUser(
      user._id,
      hashToken(token),
      new Date(Date.now() + env.passwordResetTtlMinutes * 60_000),
    );
    await emailService.sendPasswordResetEmail(user.email, token);
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const record = await passwordResetTokenRepository.findValidByTokenHash(hashToken(token));
    if (!record) {
      throw new ApiError(400, 'Reset link is invalid or has expired');
    }

    await userRepository.updateById(record.userId, {
      passwordHash: await hashPassword(newPassword),
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    await passwordResetTokenRepository.markUsed(record._id);

    // A reset means the old credentials may be compromised — end every session.
    await this.logoutAll(record.userId);
  },
};
