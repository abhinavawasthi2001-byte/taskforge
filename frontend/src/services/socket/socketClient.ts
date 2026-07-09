import { io, type Socket } from 'socket.io-client';

import { env } from '@/constants/env.constants';
import { getAccessToken } from '@/services/api/accessTokenStore';

let socket: Socket | null = null;

/**
 * Single shared Socket.IO connection for the whole app (Phase 5's
 * real-time layer) — `useIssueRealtime`/`useProjectRealtime` join/leave
 * ROOMS on this one socket rather than opening a new connection per
 * issue/project. `auth` is a function (not a plain object) so every
 * (re)connect attempt reads the CURRENT access token — the token rotates
 * on refresh, and a stale one baked in at connect time would fail
 * `socketManager.ts`'s handshake auth after the first refresh.
 */
export function getSocket(): Socket {
  socket ??= io(env.socketUrl, {
    autoConnect: false,
    withCredentials: true,
    auth: (callback) => callback({ token: getAccessToken() }),
  });
  return socket;
}

export function connectSocket(): void {
  const client = getSocket();
  if (!client.connected) {
    client.connect();
  }
}
