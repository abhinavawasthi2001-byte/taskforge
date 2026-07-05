import type { ProjectVisibility } from '@/constants/project.constants';
import type { ProjectRole } from '@/constants/projectRoles.constants';

/** Lightweight project context attached by `requireProjectAccess`, regardless of whether the caller has an explicit membership row. */
export interface RequestProjectContext {
  id: string;
  workspaceId: string;
  visibility: ProjectVisibility;
}

/** Claims attached to `req.projectMember` only when the caller has an explicit `ProjectMember` row. */
export interface RequestProjectMember {
  id: string;
  projectId: string;
  workspaceId: string;
  role: ProjectRole;
  isFavorite: boolean;
  isPinned: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      project?: RequestProjectContext;
      projectMember?: RequestProjectMember;
    }
  }
}
