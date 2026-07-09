'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import { connectSocket, getSocket } from '@/services/socket/socketClient';

/** Query key prefixes invalidated per real-time event — each entry is `[queryKeyPrefix, ...events]`. */
const INVALIDATION_MAP: Array<[string, string[]]> = [
  ['issue', ['issue:updated']],
  ['issue-history', ['issue:updated']],
  ['issue-activity', ['issue:updated', 'issue:comment_added', 'issue:time_logged']],
  ['issue-comments', ['issue:comment_added', 'issue:comment_updated', 'issue:comment_deleted']],
  ['issue-attachments', ['issue:attachment_added', 'issue:attachment_removed']],
  ['issue-watchers', ['issue:watcher_added', 'issue:watcher_removed']],
  [
    'issue-checklists',
    [
      'issue:checklist_added',
      'issue:checklist_updated',
      'issue:checklist_removed',
      'issue:checklist_item_added',
      'issue:checklist_item_updated',
      'issue:checklist_item_removed',
    ],
  ],
  ['issue-time-logs', ['issue:time_logged', 'issue:timer_started', 'issue:timer_stopped']],
  ['issue-running-timer', ['issue:timer_started', 'issue:timer_stopped']],
  ['issue-relations', ['issue:relation_added', 'issue:relation_removed']],
];

const ALL_EVENTS = [...new Set(INVALIDATION_MAP.flatMap(([, events]) => events))];

export interface TypingUser {
  userId: string;
  at: number;
}

/**
 * Joins the `issue:<id>` room for the lifetime of the component, keeps
 * every issue-scoped TanStack Query cache fresh as events arrive, and
 * exposes typing/presence state for the Comment composer and header.
 * Presence/typing are intentionally ephemeral (component state only) —
 * see `socketManager.ts` for why they're never persisted server-side.
 */
export function useIssueRealtime(issueId: string | null) {
  const queryClient = useQueryClient();
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const [viewerIds, setViewerIds] = useState<string[]>([]);
  const typingTimeouts = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    if (!issueId) {
      return;
    }

    connectSocket();
    const socket = getSocket();
    socket.emit('issue:join', issueId);
    // Captured once for this effect run — read inside the cleanup below instead of `typingTimeouts.current` directly, since the ref's `.current` Map is mutated throughout the effect's lifetime.
    const timeoutsMap = typingTimeouts.current;

    const handlers = ALL_EVENTS.map((event) => {
      const handler = () => {
        INVALIDATION_MAP.filter(([, events]) => events.includes(event)).forEach(([prefix]) => {
          queryClient.invalidateQueries({ queryKey: [prefix, issueId] });
        });
      };
      socket.on(event, handler);
      return [event, handler] as const;
    });

    const onTyping = (payload: { userId: string; issueId: string; isTyping: boolean }) => {
      if (payload.issueId !== issueId) return;
      const timeouts = typingTimeouts.current;
      const existing = timeouts.get(payload.userId);
      if (existing) clearTimeout(existing);

      if (!payload.isTyping) {
        timeouts.delete(payload.userId);
        setTypingUserIds((previous) => previous.filter((id) => id !== payload.userId));
        return;
      }

      setTypingUserIds((previous) =>
        previous.includes(payload.userId) ? previous : [...previous, payload.userId],
      );
      // Auto-clear after 5s in case a "stopped typing" event is dropped (tab closed, network blip).
      timeouts.set(
        payload.userId,
        setTimeout(() => {
          setTypingUserIds((previous) => previous.filter((id) => id !== payload.userId));
        }, 5_000),
      );
    };

    const onPresence = (payload: { userId: string; issueId: string }) => {
      if (payload.issueId !== issueId) return;
      setViewerIds((previous) =>
        previous.includes(payload.userId) ? previous : [...previous, payload.userId],
      );
    };

    socket.on('issue:typing', onTyping);
    socket.on('presence:update', onPresence);

    const presencePing = setInterval(() => socket.emit('presence:ping', { issueId }), 15_000);
    socket.emit('presence:ping', { issueId });

    return () => {
      clearInterval(presencePing);
      timeoutsMap.forEach((timeout) => clearTimeout(timeout));
      timeoutsMap.clear();
      handlers.forEach(([event, handler]) => socket.off(event, handler));
      socket.off('issue:typing', onTyping);
      socket.off('presence:update', onPresence);
      socket.emit('issue:leave', issueId);
      setTypingUserIds([]);
      setViewerIds([]);
    };
  }, [issueId, queryClient]);

  const setTyping = (isTyping: boolean) => {
    if (!issueId) return;
    getSocket().emit('issue:typing', { issueId, isTyping });
  };

  return { typingUserIds, viewerIds, setTyping };
}
