/**
 * Lightweight issue context attached by `requireIssueAccess`. `reporterId`/
 * `assigneeId` travel here (not just `req.issue.id`) so row-level "can a
 * reporter/guest edit only their OWN issue" checks in `issue.service.ts`
 * don't need a second DB round-trip.
 */
export interface RequestIssueContext {
  id: string;
  projectId: string;
  workspaceId: string;
  reporterId: string;
  assigneeId: string | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      issue?: RequestIssueContext;
    }
  }
}
