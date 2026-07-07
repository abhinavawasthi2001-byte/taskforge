'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { AuthContext } from '@/contexts/AuthContext';
import { authApi } from '@/services/auth.service';
import { socketService } from '@/services/socket.service';
import { getAccessToken } from '@/services/api/accessTokenStore';
import type { AuthUser, Permission } from '@/types/auth.types';
import type { LoginFormValues } from '@/validators/auth.schemas';

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Owns the client's view of the authenticated user.
 *
 * Auto-login: on mount it calls /auth/refresh once — if the httpOnly
 * refresh cookie is still valid the session is silently restored (new
 * access token + user) without showing the login page. Until that
 * resolves, `isLoading` is true and route guards show a loader instead
 * of prematurely redirecting.
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    authApi.restoreSession().then((restoredUser) => {
      if (!cancelled) {
        setUserState(restoredUser);
        setIsLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user) {
      const token = getAccessToken();
      if (token) {
        socketService.connect(token);
      }
    } else {
      socketService.disconnect();
    }
  }, [user]);

  const login = useCallback(async (values: LoginFormValues) => {
    const loggedInUser = await authApi.login(values);
    setUserState(loggedInUser);
    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUserState(null);
  }, []);

  const logoutAll = useCallback(async () => {
    await authApi.logoutAll();
    setUserState(null);
  }, []);

  const setUser = useCallback((nextUser: AuthUser) => {
    setUserState(nextUser);
  }, []);

  const hasPermission = useCallback(
    (permission: Permission) => user?.permissions.includes(permission) ?? false,
    [user],
  );

  const contextValue = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      login,
      logout,
      logoutAll,
      setUser,
      hasPermission,
    }),
    [user, isLoading, login, logout, logoutAll, setUser, hasPermission],
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}
