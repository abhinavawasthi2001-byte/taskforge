'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { connectSocket, getSocket } from '@/services/socket/socketClient';

const SPRINT_EVENTS = [
  'sprint:created',
  'sprint:updated',
  'sprint:archived',
  'sprint:restored',
  'sprint:deleted',
  'sprint:started',
  'sprint:completed',
  'sprint:reopened',
  'sprint:cancelled',
  'sprint:issue_added',
  'sprint:issue_removed',
  'sprint:goal_added',
  'sprint:goal_updated',
  'sprint:goal_removed',
  'sprint:retro_item_added',
  'sprint:standup_submitted',
];

/**
 * Sprints have no room of their own — every sprint event is emitted to the
 * same `project:<id>` room Boards/Issues already use, so this joins that
 * room directly rather than adding a redundant `sprint:join` handshake.
 * `sprintId` scopes which cached queries get invalidated, not which room
 * is joined — mirrors `useBoardRealtime.ts` exactly.
 */
export function useSprintRealtime(projectId: string | null, sprintId: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!projectId) return;

    connectSocket();
    const socket = getSocket();
    socket.emit('project:join', projectId);

    const handler = () => {
      queryClient.invalidateQueries({ queryKey: ['sprints'] });
      if (sprintId) {
        queryClient.invalidateQueries({ queryKey: ['sprint', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-planning', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-dashboard', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-burndown', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-burnup', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-velocity', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-goals', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-retrospective', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-standups', sprintId] });
        queryClient.invalidateQueries({ queryKey: ['sprint-activity', sprintId] });
      }
    };

    SPRINT_EVENTS.forEach((event) => socket.on(event, handler));

    return () => {
      SPRINT_EVENTS.forEach((event) => socket.off(event, handler));
      socket.emit('project:leave', projectId);
    };
  }, [projectId, sprintId, queryClient]);
}
