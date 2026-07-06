import { Types } from 'mongoose';

import { type ISprint } from '@/models/sprint.model';
import { IssueModel } from '@/models/issue.model';
import { sprintRepository } from '@/repositories/sprint.repository';
import { sprintIssueRepository } from '@/repositories/sprintIssue.repository';
import { sprintGoalRepository } from '@/repositories/sprintGoal.repository';
import { sprintVelocityRepository } from '@/repositories/sprintVelocity.repository';
import { sprintRetrospectiveRepository } from '@/repositories/sprintRetrospective.repository';
import { sprintStandupRepository } from '@/repositories/sprintStandup.repository';
import { ApiError } from '@/utils/ApiError.util';

export const sprintService = {
  async createSprint(data: Partial<ISprint>): Promise<ISprint> {
    if (!data.projectId) throw new ApiError(422, 'projectId is required');
    if (!data.workspaceId) throw new ApiError(422, 'workspaceId is required');
    if (!data.name) throw new ApiError(422, 'Sprint name is required');

    return sprintRepository.create({
      ...data,
      status: 'planning',
      isArchived: false,
    });
  },

  async getSprint(id: string): Promise<ISprint> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    return sprint;
  },

  async updateSprint(id: string, data: Partial<ISprint>): Promise<ISprint> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');

    const updated = await sprintRepository.updateById(id, { $set: data });
    return updated!;
  },

  async deleteSprint(id: string): Promise<void> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');

    // Cascade deletes
    await sprintIssueRepository.deleteBySprint(id);
    await sprintGoalRepository.deleteBySprint(id);
    await sprintVelocityRepository.deleteBySprint(id);
    await sprintRetrospectiveRepository.deleteBySprint(id);
    await sprintStandupRepository.deleteBySprint(id);

    // Clear sprintId references in issues
    await IssueModel.updateMany({ sprintId: id }, { $set: { sprintId: null } }).exec();

    await sprintRepository.deleteById(id);
  },

  async startSprint(id: string): Promise<ISprint> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    if (sprint.status !== 'planning') throw new ApiError(400, 'Only planning sprints can be started');

    // Verify no other sprint is active in this project
    const activeSprint = await sprintRepository.findActiveSprint(sprint.projectId);
    if (activeSprint) throw new ApiError(400, 'Another sprint is already active on this project');

    // Populate SprintIssue snapshot entries for current issues in this sprint
    const issuesInSprint = await IssueModel.find({ sprintId: id, isArchived: false }).exec();
    await Promise.all(
      issuesInSprint.map((issue) =>
        sprintIssueRepository.addIssueToSprint({
          sprintId: id,
          issueId: issue._id,
          initialPoints: issue.storyPoints,
          addedMidSprint: false,
        }),
      ),
    );

    return sprintRepository.updateById(id, {
      $set: {
        status: 'active',
        startDate: new Date(),
      },
    }).then((s) => s!);
  },

  /**
   * Completes a sprint:
   * 1. Calculates velocity (sum of story points of completed issues in this sprint).
   * 2. Rollover incomplete issues: either clear sprintId (backlog) or assign to target planned sprint.
   * 3. Saves stats snapshot.
   */
  async completeSprint(id: string, incompleteTargetSprintId?: string | null): Promise<ISprint> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    if (sprint.status !== 'active') throw new ApiError(400, 'Only active sprints can be completed');

    const issues = await IssueModel.find({ sprintId: id, isArchived: false })
      .populate('statusId')
      .exec();

    let committedPoints = 0;
    let completedPoints = 0;

    const completedIssueIds: Types.ObjectId[] = [];
    const incompleteIssueIds: Types.ObjectId[] = [];

    issues.forEach((issue) => {
      const pts = issue.storyPoints ?? 0;
      committedPoints += pts;

      const status = issue.statusId as any;
      if (status && status.category === 'done') {
        completedPoints += pts;
        completedIssueIds.push(issue._id);
      } else {
        incompleteIssueIds.push(issue._id);
      }
    });

    // Mark completion on sprint issues
    await Promise.all(
      completedIssueIds.map((issueId) =>
        sprintIssueRepository.logCompletion(id, issueId, new Date()),
      ),
    );

    // Save velocity snapshot
    await sprintVelocityRepository.save({
      projectId: sprint.projectId,
      sprintId: id,
      committedPoints,
      completedPoints,
    });

    // Handle unfinished items rollover
    const targetSprintId = incompleteTargetSprintId ? new Types.ObjectId(incompleteTargetSprintId) : null;
    await IssueModel.updateMany(
      { _id: { $in: incompleteIssueIds } },
      { $set: { sprintId: targetSprintId } },
    ).exec();

    // Mark completed items in SprintIssue removing tracking
    if (targetSprintId) {
      // Add incomplete ones to new sprint
      await Promise.all(
        incompleteIssueIds.map(async (issueId) => {
          const issue = issues.find((i) => i._id.equals(issueId));
          await sprintIssueRepository.addIssueToSprint({
            sprintId: targetSprintId,
            issueId,
            initialPoints: issue?.storyPoints,
            addedMidSprint: false,
          });
        }),
      );
    }

    return sprintRepository.updateById(id, {
      $set: {
        status: 'completed',
        endDate: new Date(),
        velocityCompletedPoints: completedPoints,
      },
    }).then((s) => s!);
  },

  async reopenSprint(id: string): Promise<ISprint> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    if (sprint.status !== 'completed') throw new ApiError(400, 'Only completed sprints can be reopened');

    // Verify no other sprint is active in this project
    const activeSprint = await sprintRepository.findActiveSprint(sprint.projectId);
    if (activeSprint) throw new ApiError(400, 'Another sprint is already active on this project');

    return sprintRepository.updateById(id, {
      $set: {
        status: 'active',
        endDate: null,
      },
    }).then((s) => s!);
  },

  async cancelSprint(id: string): Promise<ISprint> {
    const sprint = await sprintRepository.findById(id);
    if (!sprint) throw new ApiError(404, 'Sprint not found');
    if (sprint.status !== 'active' && sprint.status !== 'planning') {
      throw new ApiError(400, 'Only active or planning sprints can be cancelled');
    }

    // Rollover all issues back to backlog
    await IssueModel.updateMany({ sprintId: id }, { $set: { sprintId: null } }).exec();

    return sprintRepository.updateById(id, {
      $set: {
        status: 'cancelled',
        endDate: new Date(),
      },
    }).then((s) => s!);
  },
};
