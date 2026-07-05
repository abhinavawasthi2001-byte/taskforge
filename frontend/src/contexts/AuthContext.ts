import { createContext, useContext } from 'react';

import type { AuthUser, Permission } from '@/types/auth.types';
import type { LoginFormValues } from '@/validators/auth.schemas';

export interface AuthContextValue {
  /** null = signed out. Undefined never occurs — see isLoading. */
  user: AuthUser | null;
  /** True during the boot-time silent session restore. */
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (values: LoginFormValues) => Promise<AuthUser>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  /** Replace the cached user after profile/avatar mutations. */
  setUser: (user: AuthUser) => void;
  hasPermission: (permission: Permission) => boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
