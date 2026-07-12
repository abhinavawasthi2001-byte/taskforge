import type { Server as HttpServer } from 'node:http';

import { Server, type Socket } from 'socket.io';

import { env } from '@/config/env.config';
import { issueRepository } from '@/repositories/issue.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { presenceService } from '@/services/presence.service';
import { verifyAccessToken } from '@/utils/jwt.util';
import { logger } from '@/utils/logger.util';

/**
 * Single, namespace-free Socket.IO server for Phase 5's real-time
 * features (live comments/status/assignee changes, activity feed,
 * presence, typing) plus Phase 9's notification/presence layer. Rooms are
 * joined client-side AFTER connecting (`project:join`/`issue:join`/
 * `workspace:join`), not derived from the handshake — a user's active
 * project/issue changes constantly as they navigate, and re-connecting on
 * every navigation would be wasteful. Each join is re-verified against
 * the SAME visibility-tiered access rule the REST middlewares enforce, so
 * a socket can't be used to read a private project/issue the connecting
 * user has no access to.
 *
 * Phase 9 additions:
 * - `user:${userId}` — joined automatically at connection (identity comes
 *   from the verified JWT, so no re-check is needed). The delivery channel
 *   for `notification:new`/`notification:update`, reaching every open tab.
 * - `workspace:${workspaceId}` — membership-verified join; carries
 *   `user:online`/`user:offline` presence transitions and
 *   `announcement:*`/`activity:new` feed events.
 * - Server-side presence registry (`presence.service.ts`): connect/
 *   disconnect maintain online state and broadcast transitions to every
 *   workspace the user belongs to — only the FIRST socket (of N tabs)
 *   emits `user:online`, only the last close emits `user:offline`.
 * - `connectionStateRecovery`: Socket.IO buffers rooms + missed events for
 *   short disconnects (≤2 min), so a laptop waking from sleep replays
 *   what it missed instead of silently dropping it ("Sync Missed Events").
 *   Longer gaps fall back to the clients' own refetch-on-reconnect.
 */

let io: Server | null = null;

async function canAccessProject(projectId: string, userId: string): Promise<boolean> {
  const project = await projectRepository.findById(projectId);
  if (!project) return false;

  const workspaceMembership = await workspaceMemberRepository.findByWorkspaceAndUser(
    project.workspaceId,
    userId,
  );
  if (!workspaceMembership || workspaceMembership.status === 'suspended') return false;

  if (project.visibility === 'private') {
    const membership = await projectMemberRepository.findByProjectAndUser(project._id, userId);
    if (!membership || membership.status === 'suspended') return false;
  }
  return true;
}

async function canAccessWorkspace(workspaceId: string, userId: string): Promise<boolean> {
  const membership = await workspaceMemberRepository.findByWorkspaceAndUser(workspaceId, userId);
  return !!membership && membership.status !== 'suspended';
}

/** Broadcast an online/offline transition to every workspace the user belongs to — only members of those workspaces can be in the rooms, so presence never leaks outside them. */
async function broadcastPresenceTransition(userId: string, isOnline: boolean): Promise<void> {
  if (!io) return;
  const workspaceIds = await workspaceMemberRepository.listWorkspaceIdsForUser(userId);
  const event = isOnline ? 'user:online' : 'user:offline';
  const payload = { userId, at: new Date().toISOString() };
  for (const workspaceId of workspaceIds) {
    io.to(`workspace:${workspaceId.toString()}`).emit(event, payload);
  }
}

function registerRoomHandlers(socket: Socket): void {
  const userId = socket.data.userId as string;

  socket.on('workspace:join', (workspaceId: unknown) => {
    if (typeof workspaceId !== 'string') return;
    canAccessWorkspace(workspaceId, userId)
      .then((allowed) => {
        if (allowed) socket.join(`workspace:${workspaceId}`);
      })
      .catch(() => undefined);
  });

  socket.on('workspace:leave', (workspaceId: unknown) => {
    if (typeof workspaceId === 'string') socket.leave(`workspace:${workspaceId}`);
  });

  socket.on('project:join', (projectId: unknown) => {
    if (typeof projectId !== 'string') return;
    canAccessProject(projectId, userId)
      .then((allowed) => {
        if (allowed) socket.join(`project:${projectId}`);
      })
      .catch(() => undefined);
  });

  socket.on('project:leave', (projectId: unknown) => {
    if (typeof projectId === 'string') socket.leave(`project:${projectId}`);
  });

  socket.on('issue:join', (issueId: unknown) => {
    if (typeof issueId !== 'string') return;
    issueRepository
      .findById(issueId)
      .then(async (issue) => {
        if (!issue) return;
        const allowed = await canAccessProject(issue.projectId.toString(), userId);
        if (allowed) socket.join(`issue:${issueId}`);
      })
      .catch(() => undefined);
  });

  socket.on('issue:leave', (issueId: unknown) => {
    if (typeof issueId === 'string') socket.leave(`issue:${issueId}`);
  });

  socket.on('issue:typing', (payload: unknown) => {
    const { issueId, isTyping } = (payload ?? {}) as { issueId?: string; isTyping?: boolean };
    if (typeof issueId !== 'string') return;
    socket.to(`issue:${issueId}`).emit('issue:typing', { userId, issueId, isTyping: !!isTyping });
  });

  socket.on('presence:ping', (payload: unknown) => {
    const { issueId } = (payload ?? {}) as { issueId?: string };
    if (typeof issueId !== 'string') return;
    socket.to(`issue:${issueId}`).emit('presence:update', { userId, issueId });
  });
}

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: env.clientOrigin, credentials: true },
    // Replays rooms + buffered events after a short (≤2 min) disconnect —
    // Socket.IO's own heartbeat (pingInterval/pingTimeout defaults) detects
    // the drop; this makes the reconnect seamless instead of lossy.
    connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000 },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token as string | undefined;
    if (!token) {
      next(new Error('Authentication required'));
      return;
    }
    const payload = verifyAccessToken(token);
    if (!payload) {
      next(new Error('Invalid or expired token'));
      return;
    }
    socket.data.userId = payload.sub;
    next();
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;

    // The per-user notification channel needs no verification beyond the
    // JWT the handshake already validated — a user is always allowed to
    // hear about themselves.
    socket.join(`user:${userId}`);

    const cameOnline = presenceService.markConnected(userId, socket.id);
    if (cameOnline) {
      broadcastPresenceTransition(userId, true).catch(() => undefined);
    }

    registerRoomHandlers(socket);

    socket.on('disconnect', () => {
      const wentOffline = presenceService.markDisconnected(userId, socket.id);
      if (wentOffline) {
        broadcastPresenceTransition(userId, false).catch(() => undefined);
      }
    });
  });

  logger.info('Socket.IO server initialized');
  return io;
}

/** No-op if the socket server hasn't been initialized (e.g. running the app under a test harness) — real-time is an enhancement, never a requirement for correctness. */
export function emitToProject(projectId: string, event: string, payload: unknown): void {
  io?.to(`project:${projectId}`).emit(event, payload);
}

export function emitToIssue(issueId: string, event: string, payload: unknown): void {
  io?.to(`issue:${issueId}`).emit(event, payload);
}

/** Reaches every open tab of one user — the `notification:new`/`notification:update` delivery channel. */
export function emitToUser(userId: string, event: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitToWorkspace(workspaceId: string, event: string, payload: unknown): void {
  io?.to(`workspace:${workspaceId}`).emit(event, payload);
}
