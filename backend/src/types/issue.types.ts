export interface RequestIssueContext {
  id: string;
  key: string;
  workspaceId: string;
  projectId: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      issue?: RequestIssueContext;
    }
  }
}
