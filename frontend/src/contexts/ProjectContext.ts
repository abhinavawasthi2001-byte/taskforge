import { createContext, useContext } from 'react';

import type { Project, ProjectPermission } from '@/types/project.types';

export interface ProjectContextValue {
  /** null = no project selected (a valid state — e.g. viewing the workspace/projects-list level) or still loading. */
  currentProject: Project | null;
  /** Projects the switcher can offer without a network round-trip (bounded, the user's own memberships in the active workspace). */
  projects: Project[];
  /** Most-recently-selected project ids within the active workspace, most-recent first. */
  recentProjectIds: string[];
  isLoading: boolean;
  /** Switches the active project and persists the choice, scoped to the active workspace. */
  switchProject: (projectId: string) => void;
  /** Returns to "no project selected" (e.g. navigating back to the workspace's Projects List). */
  clearProject: () => void;
  /** Checks a permission against `currentProject.myPermissions`; false if no project is selected. */
  hasPermission: (permission: ProjectPermission) => boolean;
}

export const ProjectContext = createContext<ProjectContextValue | null>(null);

export function useProjectContext(): ProjectContextValue {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error('useProjectContext must be used within ProjectProvider');
  }

  return context;
}
