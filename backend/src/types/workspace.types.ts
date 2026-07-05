import type { WorkspaceRole } from '@/constants/workspaceRoles.constants';
import type { IWorkspaceInvitation } from '@/models/workspaceInvitation.model';

/** Claims attached to `req.workspaceMember` by `requireWorkspaceMember`. */
export interface RequestWorkspaceMember {
  id: string;
  workspaceId: string;
  role: WorkspaceRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      workspaceMember?: RequestWorkspaceMember;
      /** Set by `validateQuery` — `req.query` itself can't be reassigned under Express 5. */
      validatedQuery?: Record<string, unknown>;
      /** Set by `requireWorkspaceMemberViaInvitation` so the controller doesn't re-fetch it. */
      loadedInvitation?: IWorkspaceInvitation;
    }
  }
}
