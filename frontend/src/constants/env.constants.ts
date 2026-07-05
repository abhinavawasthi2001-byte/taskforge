/**
 * Centralized, validated access to public runtime environment variables.
 * Reading `process.env` directly anywhere else in the app is discouraged —
 * import from here instead so missing configuration fails fast and loudly.
 */

function getRequiredEnv(key: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const apiBaseUrl = getRequiredEnv('NEXT_PUBLIC_API_BASE_URL', process.env.NEXT_PUBLIC_API_BASE_URL);

export const env = {
  apiBaseUrl,
  /** Backend origin without the /api suffix — for static assets like locally-stored avatars. */
  backendOrigin: apiBaseUrl.replace(/\/api\/?$/, ''),
  socketUrl: getRequiredEnv('NEXT_PUBLIC_SOCKET_URL', process.env.NEXT_PUBLIC_SOCKET_URL),
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? 'TaskForge',
} as const;
