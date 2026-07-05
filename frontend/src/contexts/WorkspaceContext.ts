import { createContext, useContext } from 'react';

import type { Workspace, WorkspacePermission } from '@/types/workspace.types';

export interface WorkspaceContextValue {
  /** null while loading, or when the user belongs to no workspace yet. */
  currentWorkspace: Workspace | null;
  /** Workspaces the switcher can offer without a network round-trip (bounded, active-only). */
  workspaces: Workspace[];
  /** Most-recently-selected workspace ids, most-recent first — backs the switcher's "Recent" section. */
  recentWorkspaceIds: string[];
  isLoading: boolean;
  /** Switches the active workspace and persists the choice for next visit. */
  switchWorkspace: (workspaceId: string) => void;
  /** Checks a permission against `currentWorkspace.myPermissions`; false if no workspace is selected. */
  hasPermission: (permission: WorkspacePermission) => boolean;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspaceContext(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);

  if (!context) {
    throw new Error('useWorkspaceContext must be used within WorkspaceProvider');
  }

  return context;
}
