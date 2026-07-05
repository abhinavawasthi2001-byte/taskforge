import axios from 'axios';

import { env } from '@/constants/env.constants';
import { clearAccessToken, setAccessToken } from '@/services/api/accessTokenStore';
import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { AuthSession, AuthUser, LoginResponseData } from '@/types/auth.types';
import type {
  ChangePasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
  UpdateProfileFormValues,
} from '@/validators/auth.schemas';

/** All /api/auth calls live here — components/hooks never touch axios. */
export const authApi = {
  async register(values: RegisterFormValues): Promise<AuthUser> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
      '/auth/register',
      values,
    );
    return data.data!.user;
  },

  async login(values: LoginFormValues): Promise<AuthUser> {
    const { data } = await httpClient.post<ApiSuccessResponse<LoginResponseData>>(
      '/auth/login',
      values,
    );
    setAccessToken(data.data!.accessToken);
    return data.data!.user;
  },

  /**
   * Boot-time session restore. Uses a bare axios call (not httpClient) so
   * a failed refresh never triggers the interceptor's retry logic.
   */
  async restoreSession(): Promise<AuthUser | null> {
    try {
      const { data } = await axios.post<ApiSuccessResponse<LoginResponseData>>(
        `${env.apiBaseUrl}/auth/refresh`,
        {},
        { withCredentials: true },
      );
      setAccessToken(data.data!.accessToken);
      return data.data!.user;
    } catch {
      clearAccessToken();
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await httpClient.post('/auth/logout');
    } finally {
      clearAccessToken();
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await httpClient.post('/auth/logout-all');
    } finally {
      clearAccessToken();
    }
  },

  async verifyEmail(token: string): Promise<string> {
    const { data } = await httpClient.post<ApiSuccessResponse>('/auth/verify-email', { token });
    return data.message;
  },

  async resendVerification(email: string): Promise<string> {
    const { data } = await httpClient.post<ApiSuccessResponse>('/auth/resend-verification', {
      email,
    });
    return data.message;
  },

  async forgotPassword(email: string): Promise<string> {
    const { data } = await httpClient.post<ApiSuccessResponse>('/auth/forgot-password', { email });
    return data.message;
  },

  async resetPassword(token: string, password: string, confirmPassword: string): Promise<string> {
    const { data } = await httpClient.post<ApiSuccessResponse>('/auth/reset-password', {
      token,
      password,
      confirmPassword,
    });
    return data.message;
  },

  async getMe(): Promise<AuthUser> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ user: AuthUser }>>('/auth/me');
    return data.data!.user;
  },

  async updateProfile(values: Partial<UpdateProfileFormValues>): Promise<AuthUser> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ user: AuthUser }>>(
      '/auth/profile',
      values,
    );
    return data.data!.user;
  },

  async changePassword(values: ChangePasswordFormValues): Promise<string> {
    const { data } = await httpClient.patch<ApiSuccessResponse>('/auth/password', values);
    return data.message;
  },

  async uploadAvatar(file: Blob): Promise<AuthUser> {
    const formData = new FormData();
    formData.append('avatar', file, 'avatar.png');
    const { data } = await httpClient.post<ApiSuccessResponse<{ user: AuthUser }>>(
      '/auth/avatar',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return data.data!.user;
  },

  async deleteAvatar(): Promise<AuthUser> {
    const { data } =
      await httpClient.delete<ApiSuccessResponse<{ user: AuthUser }>>('/auth/avatar');
    return data.data!.user;
  },

  async listSessions(): Promise<AuthSession[]> {
    const { data } =
      await httpClient.get<ApiSuccessResponse<{ sessions: AuthSession[] }>>('/auth/sessions');
    return data.data!.sessions;
  },

  async revokeSession(sessionId: string): Promise<void> {
    await httpClient.delete(`/auth/sessions/${sessionId}`);
  },
};
