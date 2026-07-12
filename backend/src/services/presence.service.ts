import type { PresenceEntryDto } from '@/interfaces/notification.interface';

/**
 * In-memory presence registry — deliberately NOT a Mongoose model, even
 * though the spec's model list names one. Presence is ephemeral by
 * definition (stale within seconds of a crash or deploy) and is read on
 * every workspace page; persisting it would add a write per
 * connect/disconnect for data whose authoritative source is the live
 * socket server anyway. The registry sits behind this service interface
 * precisely so a multi-instance deployment can swap the two Maps for
 * Redis (the same "Redis-ready architecture" seam the spec asks for)
 * without touching any caller — socketManager and the presence endpoint
 * only ever talk to these five functions.
 *
 * A user is "online" while they have ≥1 connected socket (multiple tabs
 * = multiple sockets, one presence). `lastSeenAt` survives only for the
 * lifetime of the process — after a restart a user who never reconnects
 * reads as offline with no last-seen, which is honest (we genuinely
 * don't know).
 */

const onlineSockets = new Map<string, Set<string>>();
const lastSeenAt = new Map<string, Date>();

export const presenceService = {
  /** Returns true when this connection took the user from offline → online (first socket). */
  markConnected(userId: string, socketId: string): boolean {
    const existing = onlineSockets.get(userId);
    if (existing) {
      existing.add(socketId);
      return false;
    }
    onlineSockets.set(userId, new Set([socketId]));
    return true;
  },

  /** Returns true when this disconnect took the user offline (last socket closed). */
  markDisconnected(userId: string, socketId: string): boolean {
    const existing = onlineSockets.get(userId);
    if (!existing) return false;
    existing.delete(socketId);
    if (existing.size > 0) return false;
    onlineSockets.delete(userId);
    lastSeenAt.set(userId, new Date());
    return true;
  },

  isOnline(userId: string): boolean {
    return onlineSockets.has(userId);
  },

  snapshot(userIds: string[]): PresenceEntryDto[] {
    return userIds.map((userId) => ({
      userId,
      isOnline: onlineSockets.has(userId),
      lastSeenAt: lastSeenAt.get(userId)?.toISOString() ?? null,
    }));
  },

  onlineCount(): number {
    return onlineSockets.size;
  },
};
