'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { connectSocket, getSocket } from '@/services/socket/socketClient';

const LIST_LEVEL_EVENTS = [
  'issue:created',
  'issue:updated',
  'issue:deleted',
  'issue:archived',
  'issue:restored',
  'issue:merged',
];

/**
 * Joins the `project:<id>` room so the Issues List/Table/Board stays
 * live as OTHER users create/edit/move/delete issues — separate from
 * `useIssueRealtime`, which is scoped to one issue's detail page.
 */
export function useProjectIssuesRealtime(projectId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!projectId) {
      return;
    }

    connectSocket();
    const socket = getSocket();
    socket.emit('project:join', projectId);

    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
      queryClient.invalidateQueries({ queryKey: ['issue-stats', projectId] });
    };

    LIST_LEVEL_EVENTS.forEach((event) => socket.on(event, handler));

    return () => {
      LIST_LEVEL_EVENTS.forEach((event) => socket.off(event, handler));
      socket.emit('project:leave', projectId);
    };
  }, [projectId, queryClient]);
}
