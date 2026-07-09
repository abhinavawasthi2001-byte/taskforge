import {
  IMPLICIT_VIEWER_PERMISSIONS,
  PROJECT_ROLE_PERMISSIONS,
  type ProjectPermission,
} from '@/constants/projectRoles.constants';
import type { IIssue } from '@/models/issue.model';
import { issueRepository } from '@/repositories/issue.repository';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { issueService } from '@/services/issue.service';
import { ApiError } from '@/utils/ApiError.util';
import type {
  BulkArchiveInput,
  BulkAssignInput,
  BulkDeleteInput,
  BulkDuplicateInput,
  BulkLabelsInput,
  BulkMoveInput,
  BulkPriorityInput,
  BulkStatusInput,
} from '@/validators/issue.validators';

export interface BulkResult {
  succeeded: string[];
  failed: Array<{ issueId: string; error: string }>;
}

/**
 * Bulk endpoints are flat (`/api/issues/bulk/*`, not in the spec's
 * literal list — added because "BULK ACTIONS" can't work without them,
 * see docs/phase-5-issues.md) so a single issue's `requireIssueAccess`
 * middleware can't gate the whole request — issues in one bulk call may
 * span several projects. Permission is re-checked per issue here,
 * mirroring `requireProjectPermission`'s own logic rather than importing
 * it (that helper is an Express middleware, not a plain function).
 */
async function assertBulkPermission(
  issue: IIssue,
  actorUserId: string,
  permission: ProjectPermission,
): Promise<void> {
  const project = await projectRepository.findById(issue.projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found');
  }
  const membership = await projectMemberRepository.findByProjectAndUser(project._id, actorUserId);
  const granted = membership
    ? PROJECT_ROLE_PERMISSIONS[membership.role]
    : IMPLICIT_VIEWER_PERMISSIONS;
  if (!granted.includes(permission)) {
    throw new ApiError(
      403,
      'You do not have permission to perform this action on one or more issues',
    );
  }
}

async function runBulk(
  issueIds: string[],
  actorUserId: string,
  permission: ProjectPermission,
  action: (issue: IIssue) => Promise<void>,
): Promise<BulkResult> {
  const result: BulkResult = { succeeded: [], failed: [] };

  for (const issueId of issueIds) {
    try {
      const issue = await issueRepository.findById(issueId);
      if (!issue) {
        throw new ApiError(404, 'Issue not found');
      }
      await assertBulkPermission(issue, actorUserId, permission);
      await action(issue);
      result.succeeded.push(issueId);
    } catch (error) {
      result.failed.push({
        issueId,
        error: error instanceof ApiError ? error.message : 'Unexpected error',
      });
    }
  }

  return result;
}

export const issueBulkService = {
  assign(actorUserId: string, input: BulkAssignInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:assign', async (issue) => {
      await issueService.update(
        issue._id.toString(),
        { assigneeId: input.assigneeId },
        actorUserId,
      );
    });
  },

  status(actorUserId: string, input: BulkStatusInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:edit', async (issue) => {
      await issueService.update(issue._id.toString(), { statusId: input.statusId }, actorUserId);
    });
  },

  priority(actorUserId: string, input: BulkPriorityInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:edit', async (issue) => {
      await issueService.update(
        issue._id.toString(),
        { priorityId: input.priorityId },
        actorUserId,
      );
    });
  },

  labels(actorUserId: string, input: BulkLabelsInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:edit', async (issue) => {
      await issueService.update(issue._id.toString(), { labelIds: input.labelIds }, actorUserId);
    });
  },

  archive(actorUserId: string, input: BulkArchiveInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:edit', async (issue) => {
      await issueService.archive(issue._id.toString(), actorUserId);
    });
  },

  delete(actorUserId: string, input: BulkDeleteInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:delete', async (issue) => {
      await issueService.remove(issue._id.toString());
    });
  },

  move(actorUserId: string, input: BulkMoveInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:edit', async (issue) => {
      await issueService.move(issue._id.toString(), actorUserId, { projectId: input.projectId });
    });
  },

  duplicate(actorUserId: string, input: BulkDuplicateInput): Promise<BulkResult> {
    return runBulk(input.issueIds, actorUserId, 'issue:create', async (issue) => {
      await issueService.duplicate(issue._id.toString(), actorUserId, {});
    });
  },
};
