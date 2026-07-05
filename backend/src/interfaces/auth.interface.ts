import type { Permission, UserRole } from '@/constants/roles.constants';
import type { IUser } from '@/models/user.model';

/** Shape of a user as exposed to the client — never includes secrets. */
export interface PublicUserDto {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: UserRole;
  permissions: readonly Permission[];
  isEmailVerified: boolean;
  avatarUrl: string | null;
  phone: string;
  jobTitle: string;
  timezone: string;
  language: string;
  bio: string;
  createdAt: string;
}

export interface SessionDto {
  id: string;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export interface AuthResultDto {
  user: PublicUserDto;
  accessToken: string;
  /** Raw refresh token — controller moves this into the httpOnly cookie, never the JSON body. */
  refreshToken: string;
}

/** Request metadata captured at login/refresh time for session tracking. */
export interface RequestContext {
  ipAddress: string;
  userAgent: string;
}

export interface AuthenticatedUser {
  user: IUser;
  sessionId: string;
}
