import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { env } from '@/constants/env.constants';
import { clearAccessToken, getAccessToken, setAccessToken } from '@/services/api/accessTokenStore';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { LoginResponseData } from '@/types/auth.types';

/**
 * Preconfigured Axios instance used by every service module.
 * Centralizing base URL, timeout, credential handling, and the
 * refresh-token retry flow here means individual services never touch
 * Axios configuration directly.
 */
export const httpClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
});

// Attach the in-memory access token to every request.
httpClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Endpoints where a 401 is a real answer, not an expired access token. */
const NO_REFRESH_PATHS = ['/auth/login', '/auth/refresh', '/auth/register', '/auth/logout'];

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

// Single-flight: when several requests 401 at once (e.g. dashboard fan-out
// after the access token expires), only ONE refresh call goes out; the
// rest await the same promise and then retry with the new token.
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  refreshPromise ??= axios
    .post<ApiSuccessResponse<LoginResponseData>>(
      `${env.apiBaseUrl}/auth/refresh`,
      {},
      { withCredentials: true },
    )
    .then((response) => {
      const token = response.data.data?.accessToken;
      if (!token) {
        throw new Error('Refresh response missing access token');
      }
      setAccessToken(token);
      return token;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableRequestConfig | undefined;
    const status = error.response?.status;
    const path = config?.url ?? '';

    const shouldAttemptRefresh =
      status === 401 &&
      config &&
      !config._retried &&
      !NO_REFRESH_PATHS.some((p) => path.includes(p));

    if (!shouldAttemptRefresh) {
      throw error;
    }

    try {
      const token = await refreshAccessToken();
      config._retried = true;
      config.headers.Authorization = `Bearer ${token}`;
      return httpClient(config);
    } catch {
      // Refresh failed — session is truly over. Clear local auth state;
      // AuthProvider notices via its own failed calls and redirects.
      clearAccessToken();
      throw error;
    }
  },
);
