/** localStorage key prefixes for the active/recent project selector — scoped per workspace since a project belongs to exactly one. */
const CURRENT_PROJECT_STORAGE_PREFIX = 'taskforge-current-project-id';
const RECENT_PROJECTS_STORAGE_PREFIX = 'taskforge-recent-project-ids';

export const MAX_RECENT_PROJECTS = 5;

export function currentProjectStorageKey(workspaceId: string): string {
  return `${CURRENT_PROJECT_STORAGE_PREFIX}:${workspaceId}`;
}

export function recentProjectsStorageKey(workspaceId: string): string {
  return `${RECENT_PROJECTS_STORAGE_PREFIX}:${workspaceId}`;
}
