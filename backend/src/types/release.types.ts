/** Lightweight release context attached by `requireReleaseAccess` — see `middlewares/releaseAccess.middleware.ts`. */
export interface RequestRelease {
  id: string;
  projectId: string;
  workspaceId: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      release?: RequestRelease;
    }
  }
}
