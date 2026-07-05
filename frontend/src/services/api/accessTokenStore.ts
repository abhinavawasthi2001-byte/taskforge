/**
 * In-memory holder for the short-lived access token. Deliberately NOT
 * localStorage/sessionStorage (XSS-readable) and NOT React state (the
 * axios interceptor needs synchronous access outside the component
 * tree). A page reload drops it — the httpOnly refresh cookie silently
 * restores the session via /auth/refresh on boot.
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}
