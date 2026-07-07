import type { Server as HTTPServer } from 'node:http';
import { Server as SocketServer, type Socket } from 'socket.io';

import { verifyAccessToken } from '@/utils/jwt.util';
import { logger } from '@/utils/logger.util';
import { presenceRepository } from '@/repositories/presence.repository';

let ioInstance: SocketServer | null = null;

export const socketService = {
  broadcastToUser(userId: string, event: string, data: any): void {
    if (ioInstance) {
      ioInstance.to(`user:${userId}`).emit(event, data);
    }
  },

  broadcastToIssue(issueId: string, event: string, data: any): void {
    if (ioInstance) {
      ioInstance.to(`issue:${issueId}`).emit(event, data);
    }
  },

  broadcastToProject(projectId: string, event: string, data: any): void {
    if (ioInstance) {
      ioInstance.to(`project:${projectId}`).emit(event, data);
    }
  },

  broadcastToWorkspace(workspaceId: string, event: string, data: any): void {
    if (ioInstance) {
      ioInstance.to(`workspace:${workspaceId}`).emit(event, data);
    }
  },
};

export function initSocketServer(server: HTTPServer, clientOrigin: string): SocketServer {
  const io = new SocketServer(server, {
    cors: {
      origin: clientOrigin,
      credentials: true,
    },
    connectionStateRecovery: {
      maxDisconnectionDuration: 2 * 60 * 1000,
      skipMiddlewares: true,
    },
  });

  ioInstance = io;

  // Connection auth middleware
  io.use((socket, next) => {
    const authHeader = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : undefined;

    if (!token) {
      return next(new ApiSocketError('Authentication required'));
    }

    const payload = verifyAccessToken(token);
    if (!payload) {
      return next(new ApiSocketError('Invalid or expired access token'));
    }

    (socket as any).userId = payload.sub;
    (socket as any).userRole = payload.role;
    next();
  });

  io.on('connection', async (socket: Socket) => {
    const userId = (socket as any).userId;
    logger.info(`Socket connected: ${socket.id} (user: ${userId})`);

    // Scopes connection to user room
    socket.join(`user:${userId}`);

    // Set user online
    await presenceRepository.updatePresence(userId, 'online');
    io.emit('user:online', { userId });

    // Scopes connection to workspace updates
    socket.on('join_workspace', (workspaceId: string) => {
      socket.join(`workspace:${workspaceId}`);
      logger.debug(`Socket ${socket.id} joined workspace:${workspaceId}`);
    });

    socket.on('leave_workspace', (workspaceId: string) => {
      socket.leave(`workspace:${workspaceId}`);
      logger.debug(`Socket ${socket.id} left workspace:${workspaceId}`);
    });

    socket.on('join_project', (projectId: string) => {
      socket.join(`project:${projectId}`);
      logger.debug(`Socket ${socket.id} joined project:${projectId}`);
    });

    socket.on('leave_project', (projectId: string) => {
      socket.leave(`project:${projectId}`);
      logger.debug(`Socket ${socket.id} left project:${projectId}`);
    });

    // Room scope details for issues details panels
    socket.on('join_issue', async (issueId: string) => {
      socket.join(`issue:${issueId}`);
      logger.debug(`Socket ${socket.id} joined issue:${issueId}`);

      await presenceRepository.updatePresence(userId, 'online', null, issueId);

      // Broadcast presence updates
      io.emit('presence:update', {
        issueId,
        userId,
        action: 'join',
      });
    });

    socket.on('leave_issue', async (issueId: string) => {
      socket.leave(`issue:${issueId}`);
      logger.debug(`Socket ${socket.id} left issue:${issueId}`);

      await presenceRepository.updatePresence(userId, 'online', null, null);

      io.emit('presence:update', {
        issueId,
        userId,
        action: 'leave',
      });
    });

    socket.on('typing_start', ({ issueId, username }: { issueId: string; username: string }) => {
      socket.to(`issue:${issueId}`).emit('typing:status', {
        issueId,
        userId,
        username,
        isTyping: true,
      });
    });

    socket.on('typing_stop', ({ issueId, username }: { issueId: string; username: string }) => {
      socket.to(`issue:${issueId}`).emit('typing:status', {
        issueId,
        userId,
        username,
        isTyping: false,
      });
    });

    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.id}`);
      await presenceRepository.updatePresence(userId, 'offline');
      io.emit('user:offline', { userId });
    });
  });

  return io;
}

class ApiSocketError extends Error {
  data: any;
  constructor(message: string) {
    super(message);
    this.name = 'ApiSocketError';
    this.data = { message };
  }
}
