'use client';

import { useEffect, useRef } from 'react';

import { searchApi } from '@/services/search.service';
import type { RecentItemEntityType } from '@/types/search.types';

/**
 * Fire-and-forget "I viewed this" beacon — mounted on an issue/project/
 * board/sprint/release detail page. Deduplicates on `entityId` within one
 * mount so navigating within the same page (e.g. switching tabs) doesn't
 * re-fire; a genuinely new entity id (or workspace) fires again.
 */
export function useRecordRecentItem(
  workspaceId: string | null,
  entityType: RecentItemEntityType,
  entityId: string | null,
): void {
  const lastRecorded = useRef<string | null>(null);

  useEffect(() => {
    if (!workspaceId || !entityId) return;
    const key = `${workspaceId}:${entityType}:${entityId}`;
    if (lastRecorded.current === key) return;
    lastRecorded.current = key;
    searchApi.recordRecentItem(workspaceId, entityType, entityId).catch(() => undefined);
  }, [workspaceId, entityType, entityId]);
}
