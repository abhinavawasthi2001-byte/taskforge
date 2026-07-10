'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { connectSocket, getSocket } from '@/services/socket/socketClient';

const BOARD_EVENTS = [
  'board:created',
  'board:updated',
  'board:archived',
  'board:restored',
  'board:deleted',
  'board:column_created',
  'board:column_updated',
  'board:column_deleted',
  'board:columns_reordered',
  'board:issue_moved',
];

/**
 * Boards have no room of their own — every board event is emitted to the
 * SAME `project:<id>` room Issues' real-time hooks already use (a board
 * is just a view over one project), so this joins that room directly
 * rather than adding a redundant `board:join` handshake. `boardId` scopes
 * which cached queries get invalidated, not which room is joined.
 */
export function useBoardRealtime(projectId: string | null, boardId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!projectId) return;

    connectSocket();
    const socket = getSocket();
    socket.emit('project:join', projectId);

    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] });
      if (boardId) {
        queryClient.invalidateQueries({ queryKey: ['board', boardId] });
        queryClient.invalidateQueries({ queryKey: ['board-dashboard', boardId] });
        queryClient.invalidateQueries({ queryKey: ['board-backlog', boardId] });
        queryClient.invalidateQueries({ queryKey: ['board-activity', boardId] });
      }
    };

    BOARD_EVENTS.forEach((event) => socket.on(event, handler));

    return () => {
      BOARD_EVENTS.forEach((event) => socket.off(event, handler));
      socket.emit('project:leave', projectId);
    };
  }, [projectId, boardId, queryClient]);
}
