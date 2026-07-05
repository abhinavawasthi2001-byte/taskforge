export type UserRole = 'owner' | 'admin' | 'project_manager' | 'developer' | 'reporter' | 'guest';

export type Permission =
  | 'user:manage'
  | 'project:create'
  | 'project:manage'
  | 'issue:create'
  | 'issue:edit'
  | 'issue:comment'
  | 'issue:view';

/** Mirrors the backend's PublicUserDto exactly. */
export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
  isEmailVerified: boolean;
  avatarUrl: string | null;
  phone: string;
  jobTitle: string;
  timezone: string;
  language: string;
  bio: string;
  createdAt: string;
}

export interface AuthSession {
  id: string;
  browser: string;
  os: string;
  ipAddress: string;
  location: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export interface LoginResponseData {
  user: AuthUser;
  accessToken: string;
}
