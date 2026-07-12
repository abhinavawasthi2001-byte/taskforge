'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { notificationApi } from '@/services/notification.service';
import { connectSocket, getSocket } from '@/services/socket/socketClient';

/**
 * Live workspace presence: joins the `workspace:${id}` room (Phase 9's
 * new room type — membership re-verified server-side), snapshots presence
 * over REST, then keeps it current from `user:online`/`user:offline`
 * transitions and refreshes the announcement banner on
 * `announcement:new`/`announcement:update`. The workspace room is ALSO
 * what carries `activity:new` for the Activity Center's live refresh.
 */
export function useWorkspacePresence(workspaceId: string | null) {
  const queryClient = useQueryClient();

  const presenceQuery = useQuery({
    queryKey: ['presence', workspaceId],
    queryFn: () => notificationApi.presence(workspaceId!),
    enabled: workspaceId !== null,
  });

  useEffect(() => {
    if (!workspaceId) return;

    connectSocket();
    const socket = getSocket();
    socket.emit('workspace:join', workspaceId);

    const invalidatePresence = () => {
      queryClient.invalidateQueries({ queryKey: ['presence', workspaceId] });
    };
    const invalidateActivity = () => {
      queryClient.invalidateQueries({ queryKey: ['activity-feed'] });
    };
    const invalidateAnnouncements = () => {
      queryClient.invalidateQueries({ queryKey: ['announcements', workspaceId] });
    };

    socket.on('user:online', invalidatePresence);
    socket.on('user:offline', invalidatePresence);
    socket.on('activity:new', invalidateActivity);
    socket.on('announcement:new', invalidateAnnouncements);
    socket.on('announcement:update', invalidateAnnouncements);

    return () => {
      socket.emit('workspace:leave', workspaceId);
      socket.off('user:online', invalidatePresence);
      socket.off('user:offline', invalidatePresence);
      socket.off('activity:new', invalidateActivity);
      socket.off('announcement:new', invalidateAnnouncements);
      socket.off('announcement:update', invalidateAnnouncements);
    };
  }, [workspaceId, queryClient]);

  return presenceQuery;
}
