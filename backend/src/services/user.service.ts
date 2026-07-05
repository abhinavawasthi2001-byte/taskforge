import type { Types } from 'mongoose';

import type { PublicUserDto, SessionDto } from '@/interfaces/auth.interface';
import { sessionRepository } from '@/repositories/session.repository';
import { refreshTokenRepository } from '@/repositories/token.repository';
import { userRepository } from '@/repositories/user.repository';
import { storageService } from '@/services/storage.service';
import { ApiError } from '@/utils/ApiError.util';
import { hashPassword, verifyPassword } from '@/utils/password.util';
import { toPublicUser, toSessionDto } from '@/utils/userMapper.util';

interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  username?: string;
  phone?: string;
  jobTitle?: string;
  timezone?: string;
  language?: string;
  bio?: string;
}

interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  logoutOtherDevices: boolean;
}

export const userService = {
  async getProfile(userId: Types.ObjectId | string): Promise<PublicUserDto> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    return toPublicUser(user);
  },

  async updateProfile(
    userId: Types.ObjectId | string,
    input: UpdateProfileInput,
  ): Promise<PublicUserDto> {
    if (input.username) {
      const existing = await userRepository.findByUsername(input.username);
      if (existing && existing._id.toString() !== userId.toString()) {
        throw new ApiError(409, 'This username is already taken');
      }
    }

    const user = await userRepository.updateById(userId, {
      ...input,
      ...(input.username ? { username: input.username.toLowerCase() } : {}),
    });
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    return toPublicUser(user);
  },

  async changePassword(
    userId: Types.ObjectId | string,
    currentSessionId: string,
    input: ChangePasswordInput,
  ): Promise<void> {
    const user = await userRepository.findByIdWithPassword(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const currentValid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!currentValid) {
      throw new ApiError(400, 'Current password is incorrect');
    }

    await userRepository.updateById(userId, {
      passwordHash: await hashPassword(input.newPassword),
      passwordChangedAt: new Date(),
    });

    if (input.logoutOtherDevices) {
      const sessions = await sessionRepository.listActiveForUser(userId);
      await Promise.all(
        sessions
          .filter((session) => session._id.toString() !== currentSessionId)
          .map(async (session) => {
            await refreshTokenRepository.revokeBySession(session._id);
            await sessionRepository.revoke(session._id);
          }),
      );
    }
  },

  async uploadAvatar(
    userId: Types.ObjectId | string,
    file: { buffer: Buffer; mimetype: string },
  ): Promise<PublicUserDto> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    const stored = await storageService.saveAvatar(file.buffer, file.mimetype);

    // Replace-then-delete so a failed upload never leaves the user avatar-less.
    if (user.avatarStorageKey) {
      await storageService.deleteAvatar(user.avatarStorageKey).catch(() => undefined);
    }

    const updated = await userRepository.updateById(userId, {
      avatarUrl: stored.url,
      avatarStorageKey: stored.storageKey,
    });

    return toPublicUser(updated ?? user);
  },

  async deleteAvatar(userId: Types.ObjectId | string): Promise<PublicUserDto> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }

    if (user.avatarStorageKey) {
      await storageService.deleteAvatar(user.avatarStorageKey).catch(() => undefined);
    }

    const updated = await userRepository.updateById(userId, {
      avatarUrl: null,
      avatarStorageKey: null,
    });

    return toPublicUser(updated ?? user);
  },

  async listSessions(
    userId: Types.ObjectId | string,
    currentSessionId: string,
  ): Promise<SessionDto[]> {
    const sessions = await sessionRepository.listActiveForUser(userId);
    return sessions.map((session) => toSessionDto(session, currentSessionId));
  },

  async revokeSession(
    userId: Types.ObjectId | string,
    currentSessionId: string,
    targetSessionId: string,
  ): Promise<void> {
    const session = await sessionRepository.findById(targetSessionId);

    if (!session || session.userId.toString() !== userId.toString()) {
      throw new ApiError(404, 'Session not found');
    }
    if (session._id.toString() === currentSessionId) {
      throw new ApiError(400, 'Use logout to end the current session');
    }

    await refreshTokenRepository.revokeBySession(session._id);
    await sessionRepository.revoke(session._id);
  },
};
