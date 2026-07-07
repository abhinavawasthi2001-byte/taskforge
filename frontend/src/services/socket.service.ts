import { io, Socket } from 'socket.io-client';
import { env } from '@/constants/env.constants';

let socketInstance: Socket | null = null;

export const socketService = {
  connect(token: string): Socket {
    if (socketInstance?.connected) return socketInstance;

    socketInstance = io(env.socketUrl, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketInstance.on('connect', () => {
      console.log('[Socket] Connected to server');
    });

    socketInstance.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected from server:', reason);
    });

    return socketInstance;
  },

  disconnect(): void {
    if (socketInstance) {
      socketInstance.disconnect();
      socketInstance = null;
    }
  },

  getSocket(): Socket | null {
    return socketInstance;
  },

  joinWorkspace(workspaceId: string): void {
    if (socketInstance) {
      socketInstance.emit('join_workspace', workspaceId);
    }
  },

  leaveWorkspace(workspaceId: string): void {
    if (socketInstance) {
      socketInstance.emit('leave_workspace', workspaceId);
    }
  },

  joinProject(projectId: string): void {
    if (socketInstance) {
      socketInstance.emit('join_project', projectId);
    }
  },

  leaveProject(projectId: string): void {
    if (socketInstance) {
      socketInstance.emit('leave_project', projectId);
    }
  },

  joinIssue(issueId: string): void {
    if (socketInstance) {
      socketInstance.emit('join_issue', issueId);
    }
  },

  leaveIssue(issueId: string): void {
    if (socketInstance) {
      socketInstance.emit('leave_issue', issueId);
    }
  },

  emitTypingStart(issueId: string, username: string): void {
    if (socketInstance) {
      socketInstance.emit('typing_start', { issueId, username });
    }
  },

  emitTypingStop(issueId: string, username: string): void {
    if (socketInstance) {
      socketInstance.emit('typing_stop', { issueId, username });
    }
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  on(event: string, callback: (...args: any[]) => void): void {
    if (socketInstance) {
      socketInstance.on(event, callback);
    }
  },

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  off(event: string, callback?: (...args: any[]) => void): void {
    if (socketInstance) {
      socketInstance.off(event, callback);
    }
  },
};
