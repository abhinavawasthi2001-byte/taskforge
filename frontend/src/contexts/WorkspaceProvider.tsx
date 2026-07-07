'use client';

import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  CURRENT_WORKSPACE_STORAGE_KEY,
  MAX_RECENT_WORKSPACES,
  RECENT_WORKSPACES_STORAGE_KEY,
} from '@/constants/workspaceStorage.constants';
import { useAuth } from '@/contexts/AuthContext';
import { WorkspaceContext } from '@/contexts/WorkspaceContext';
import { workspaceApi } from '@/services/workspace.service';
import { socketService } from '@/services/socket.service';
import type { WorkspacePermission } from '@/types/workspace.types';

interface WorkspaceProviderProps {
  children: ReactNode;
}

function readStoredList(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * Owns "which workspace is currently active" for the whole app — the
 * switcher, page headers, and workspace-scoped pages all read from here
 * instead of re-deriving it. Fetches a small, unpaginated, active-only
 * workspace list purely to resolve the switcher/current-workspace UI
 * (bounded by how many workspaces one person realistically belongs to,
 * same reasoning as the backend's `listForUser`); the full searchable,
 * paginated Workspaces List page uses its own `useWorkspaces` call with
 * its own params and query key, independent of this one.
 */
export function WorkspaceProvider({ children }: WorkspaceProviderProps) {
  const { isAuthenticated } = useAuth();
  const [currentWorkspaceId, setCurrentWorkspaceIdState] = useState<string | null>(null);
  const [recentWorkspaceIds, setRecentWorkspaceIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Reading localStorage must happen client-side only, after mount, to avoid an SSR/hydration mismatch.
  useEffect(() => {
    setCurrentWorkspaceIdState(window.localStorage.getItem(CURRENT_WORKSPACE_STORAGE_KEY));
    setRecentWorkspaceIds(readStoredList(RECENT_WORKSPACES_STORAGE_KEY));
    setHydrated(true);
  }, []);

  const { data, isLoading: isListLoading } = useQuery({
    queryKey: ['workspaces', 'switcher'],
    queryFn: () => workspaceApi.list({ filter: 'active', limit: 50 }),
    enabled: isAuthenticated,
  });

  const workspaces = useMemo(() => data?.items ?? [], [data]);

  const currentWorkspace = useMemo(() => {
    if (workspaces.length === 0) {
      return null;
    }
    return workspaces.find((workspace) => workspace.id === currentWorkspaceId) ?? workspaces[0];
  }, [workspaces, currentWorkspaceId]);

  // Stored id may be stale (workspace deleted/archived/left) or never set — fall back to the first workspace once the list resolves.
  useEffect(() => {
    if (!hydrated || !currentWorkspace || currentWorkspace.id === currentWorkspaceId) {
      return;
    }
    window.localStorage.setItem(CURRENT_WORKSPACE_STORAGE_KEY, currentWorkspace.id);
    setCurrentWorkspaceIdState(currentWorkspace.id);
  }, [hydrated, currentWorkspace, currentWorkspaceId]);

  useEffect(() => {
    if (currentWorkspace?.id) {
      socketService.joinWorkspace(currentWorkspace.id);
      return () => {
        socketService.leaveWorkspace(currentWorkspace.id);
      };
    }
  }, [currentWorkspace?.id]);

  const switchWorkspace = useCallback((workspaceId: string) => {
    window.localStorage.setItem(CURRENT_WORKSPACE_STORAGE_KEY, workspaceId);
    setCurrentWorkspaceIdState(workspaceId);

    setRecentWorkspaceIds((previous) => {
      const next = [workspaceId, ...previous.filter((id) => id !== workspaceId)].slice(
        0,
        MAX_RECENT_WORKSPACES,
      );
      window.localStorage.setItem(RECENT_WORKSPACES_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const hasPermission = useCallback(
    (permission: WorkspacePermission) =>
      currentWorkspace?.myPermissions.includes(permission) ?? false,
    [currentWorkspace],
  );

  const contextValue = useMemo(
    () => ({
      currentWorkspace,
      workspaces,
      recentWorkspaceIds,
      isLoading: isAuthenticated && (isListLoading || !hydrated),
      switchWorkspace,
      hasPermission,
    }),
    [
      currentWorkspace,
      workspaces,
      recentWorkspaceIds,
      isAuthenticated,
      isListLoading,
      hydrated,
      switchWorkspace,
      hasPermission,
    ],
  );

  return <WorkspaceContext.Provider value={contextValue}>{children}</WorkspaceContext.Provider>;
}
