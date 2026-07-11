/** Lightweight sprint context attached by `requireSprintAccess` — see `middlewares/sprintAccess.middleware.ts`. Mirrors `RequestBoard` (Phase 6). */
export interface RequestSprint {
  id: string;
  boardId: string;
  projectId: string;
  workspaceId: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      sprint?: RequestSprint;
    }
  }
}
