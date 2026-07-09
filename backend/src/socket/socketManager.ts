import type { Server as HttpServer } from 'node:http';

import { Server, type Socket } from 'socket.io';

import { env } from '@/config/env.config';
import { issueRepository } from '@/repositories/issue.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { verifyAccessToken } from '@/utils/jwt.util';
import { logger } from '@/utils/logger.util';

/**
 * Single, namespace-free Socket.IO server for Phase 5's real-time
 * features (live comments/status/assignee changes, activity feed,
 * presence, typing). Rooms are joined client-side AFTER connecting
 * (`project:join`/`issue:join`), not derived from the handshake — a
 * user's active project/issue changes constantly as they navigate, and
 * re-connecting on every navigation would be wasteful. Each join is
 * re-verified against the SAME visibility-tiered access rule
 * `issueAccess.middleware.ts`/`projectAccess.middleware.ts` enforce over
 * REST, so a socket can't be used to read a private project/issue the
 * connecting user has no access to.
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

function registerRoomHandlers(socket: Socket): void {
  const userId = socket.data.userId as string;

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
    registerRoomHandlers(socket);
    socket.on('disconnect', () => undefined);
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
