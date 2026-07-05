import { ROLE_PERMISSIONS } from '@/constants/roles.constants';
import type { PublicUserDto, SessionDto } from '@/interfaces/auth.interface';
import type { ISession } from '@/models/session.model';
import type { IUser } from '@/models/user.model';

/** Single place deciding which user fields the API exposes. */
export function toPublicUser(user: IUser): PublicUserDto {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    email: user.email,
    role: user.role,
    permissions: ROLE_PERMISSIONS[user.role],
    isEmailVerified: user.isEmailVerified,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    jobTitle: user.jobTitle,
    timezone: user.timezone,
    language: user.language,
    bio: user.bio,
    createdAt: user.createdAt.toISOString(),
  };
}

export function toSessionDto(session: ISession, currentSessionId: string): SessionDto {
  return {
    id: session._id.toString(),
    browser: session.browser,
    os: session.os,
    ipAddress: session.ipAddress,
    location: session.location,
    lastActiveAt: session.lastActiveAt.toISOString(),
    isCurrent: session._id.toString() === currentSessionId,
  };
}
