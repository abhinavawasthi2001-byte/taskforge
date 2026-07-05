'use client';

import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  currentProjectStorageKey,
  MAX_RECENT_PROJECTS,
  recentProjectsStorageKey,
} from '@/constants/projectStorage.constants';
import { ProjectContext } from '@/contexts/ProjectContext';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { projectApi } from '@/services/project.service';
import type { ProjectPermission } from '@/types/project.types';

interface ProjectProviderProps {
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
 * Owns "which project is currently active within the active workspace" —
 * one level down the hierarchy from WorkspaceProvider (Workspace →
 * Projects → Selected Project). Resets whenever the active workspace
 * changes, since a project belongs to exactly one workspace — each
 * workspace has its own localStorage key, so switching workspaces
 * naturally restores that workspace's own last-selected project (or
 * none) rather than carrying over the previous workspace's selection.
 *
 * Fetches a small, unpaginated list of the user's own project
 * memberships (`filter: 'my'`) purely to resolve the selector UI; the
 * full Projects List page (which can also show public/internal projects
 * the user isn't an explicit member of) uses its own `useProjects` call
 * with its own params, independent of this one.
 */
export function ProjectProvider({ children }: ProjectProviderProps) {
  const { currentWorkspace } = useWorkspaceContext();
  const workspaceId = currentWorkspace?.id ?? null;

  const [currentProjectId, setCurrentProjectIdState] = useState<string | null>(null);
  const [recentProjectIds, setRecentProjectIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!workspaceId) {
      setCurrentProjectIdState(null);
      setRecentProjectIds([]);
      setHydrated(true);
      return;
    }
    setCurrentProjectIdState(window.localStorage.getItem(currentProjectStorageKey(workspaceId)));
    setRecentProjectIds(readStoredList(recentProjectsStorageKey(workspaceId)));
    setHydrated(true);
  }, [workspaceId]);

  const { data, isLoading: isListLoading } = useQuery({
    queryKey: ['projects', 'selector', workspaceId],
    queryFn: () => projectApi.list({ workspaceId: workspaceId!, filter: 'my', limit: 50 }),
    enabled: workspaceId !== null,
  });

  const projects = useMemo(() => data?.items ?? [], [data]);

  const currentProject = useMemo(
    () => projects.find((project) => project.id === currentProjectId) ?? null,
    [projects, currentProjectId],
  );

  const switchProject = useCallback(
    (projectId: string) => {
      if (!workspaceId) {
        return;
      }
      window.localStorage.setItem(currentProjectStorageKey(workspaceId), projectId);
      setCurrentProjectIdState(projectId);

      setRecentProjectIds((previous) => {
        const next = [projectId, ...previous.filter((id) => id !== projectId)].slice(
          0,
          MAX_RECENT_PROJECTS,
        );
        window.localStorage.setItem(recentProjectsStorageKey(workspaceId), JSON.stringify(next));
        return next;
      });
    },
    [workspaceId],
  );

  const clearProject = useCallback(() => {
    if (!workspaceId) {
      return;
    }
    window.localStorage.removeItem(currentProjectStorageKey(workspaceId));
    setCurrentProjectIdState(null);
  }, [workspaceId]);

  const hasPermission = useCallback(
    (permission: ProjectPermission) => currentProject?.myPermissions.includes(permission) ?? false,
    [currentProject],
  );

  const contextValue = useMemo(
    () => ({
      currentProject,
      projects,
      recentProjectIds,
      isLoading: workspaceId !== null && (isListLoading || !hydrated),
      switchProject,
      clearProject,
      hasPermission,
    }),
    [
      currentProject,
      projects,
      recentProjectIds,
      workspaceId,
      isListLoading,
      hydrated,
      switchProject,
      clearProject,
      hasPermission,
    ],
  );

  return <ProjectContext.Provider value={contextValue}>{children}</ProjectContext.Provider>;
}
