
import { Types } from 'mongoose';

import { sprintRepository } from '@/repositories/sprint.repository';
import { sprintIssueRepository } from '@/repositories/sprintIssue.repository';
import { IssueModel } from '@/models/issue.model';
import { SprintModel } from '@/models/sprint.model';
import { analyticsSnapshotRepository } from '@/repositories/analyticsSnapshot.repository';
import { ApiError } from '@/utils/ApiError.util';

export const analyticsService = {
  /**
   * Computes burndown data points day by day:
   * Days: array of dates from startDate to endDate
   * Ideal Line: straight line descending from total story points to 0
   * Actual Line: remaining story points as of each day (looking at issue completion dates)
   */
  async getBurndownData(sprintId: string) {
    const sprint = await sprintRepository.findById(sprintId);
    if (!sprint) throw new ApiError(404, 'Sprint not found');

    const start = sprint.startDate || new Date();
    const end = sprint.endDate || new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000); // Default 2 weeks

    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) || 1;

    // Get all sprint issues tracked in this sprint
    const sprintIssues = await sprintIssueRepository.findAllIssuesIncludingRemoved(sprintId);
    const issueIds = sprintIssues.map((si) => si.issueId);

    // Load actual issue documents to fetch completion dates and story points
    const issues = await IssueModel.find({ _id: { $in: issueIds } }).exec();
    const issueMap = new Map(issues.map((i) => [i._id.toString(), i]));

    let totalPointsCommitted = 0;
    sprintIssues.forEach((si) => {
      if (!si.removedAt) {
        const issue = issueMap.get(si.issueId.toString());
        totalPointsCommitted += issue?.storyPoints ?? si.initialPoints ?? 0;
      }
    });

    const dataPoints = [];
    const tempDate = new Date(start);
    tempDate.setHours(0, 0, 0, 0);

    for (let day = 0; day <= totalDays; day++) {
      const currentDate = new Date(tempDate.getTime() + day * 24 * 60 * 60 * 1000);
      currentDate.setHours(23, 59, 59, 999);

      let remainingPoints = 0;

      sprintIssues.forEach((si) => {
        // Was this issue added to the sprint as of this day?
        const added = si.addedAt <= currentDate;
        // Was it removed before or during this day?
        const removed = si.removedAt && si.removedAt <= currentDate;
        // Was it completed after this day? (if not completed yet, or completed date > current day)
        const completed = si.completedAt && si.completedAt <= currentDate;

        if (added && !removed) {
          const issue = issueMap.get(si.issueId.toString());
          const pts = issue?.storyPoints ?? si.finalPoints ?? 0;

          if (!completed) {
            remainingPoints += pts;
          }
        }
      });

      // Ideal line computation
      const idealRemaining = Math.max(0, totalPointsCommitted - (totalPointsCommitted / totalDays) * day);

      dataPoints.push({
        day: day + 1,
        date: currentDate.toISOString().split('T')[0],
        ideal: parseFloat(idealRemaining.toFixed(1)),
        actual: remainingPoints,
      });
    }

    return {
      sprintId,
      sprintName: sprint.name,
      totalPointsCommitted,
      dataPoints,
    };
  },

  /**
   * Computes burnup data points:
   * Total Scope: Sum of story points of all issues currently in the sprint as of each day (scope changes)
   * Completed Work: Cumulative story points completed as of each day
   */
  async getBurnupData(sprintId: string) {
    const sprint = await sprintRepository.findById(sprintId);
    if (!sprint) throw new ApiError(404, 'Sprint not found');

    const start = sprint.startDate || new Date();
    const end = sprint.endDate || new Date(start.getTime() + 14 * 24 * 60 * 60 * 1000);

    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) || 1;

    const sprintIssues = await sprintIssueRepository.findAllIssuesIncludingRemoved(sprintId);
    const issueIds = sprintIssues.map((si) => si.issueId);

    const issues = await IssueModel.find({ _id: { $in: issueIds } }).exec();
    const issueMap = new Map(issues.map((i) => [i._id.toString(), i]));

    const dataPoints = [];
    const tempDate = new Date(start);
    tempDate.setHours(0, 0, 0, 0);

    for (let day = 0; day <= totalDays; day++) {
      const currentDate = new Date(tempDate.getTime() + day * 24 * 60 * 60 * 1000);
      currentDate.setHours(23, 59, 59, 999);

      let totalScope = 0;
      let completedScope = 0;

      sprintIssues.forEach((si) => {
        const added = si.addedAt <= currentDate;
        const removed = si.removedAt && si.removedAt <= currentDate;
        const completed = si.completedAt && si.completedAt <= currentDate;

        if (added && !removed) {
          const issue = issueMap.get(si.issueId.toString());
          const pts = issue?.storyPoints ?? si.finalPoints ?? 0;
          totalScope += pts;

          if (completed) {
            completedScope += pts;
          }
        }
      });

      dataPoints.push({
        day: day + 1,
        date: currentDate.toISOString().split('T')[0],
        totalScope,
        completedScope,
      });
    }

    return {
      sprintId,
      sprintName: sprint.name,
      dataPoints,
    };
  },

  /**
   * Calculates velocity metrics for project sprints.
   */
  async getProjectVelocity(projectId: string | Types.ObjectId, workspaceId: string): Promise<any> {
    const cacheKey = `velocity:${projectId}`;
    const cached = await analyticsSnapshotRepository.getSnapshot(workspaceId, cacheKey);
    if (cached) return cached.data;

    const sprints = await SprintModel.find({ projectId }).sort({ startDate: 1 }).exec();

    const velocityData = await Promise.all(
      sprints.map(async (s) => {
        const completedIssues = await IssueModel.find({
          sprintId: s._id,
        }).populate('statusId').exec();

        const committedPoints = completedIssues.reduce((sum, issue) => sum + (issue.storyPoints || 0), 0);
        const completedPoints = completedIssues.reduce((sum, issue) => {
          const isDone = (issue.statusId as any)?.category === 'done' || (issue.statusId as any)?.name === 'Done';
          return isDone ? sum + (issue.storyPoints || 0) : sum;
        }, 0);

        return {
          sprintName: s.name,
          committed: committedPoints,
          completed: completedPoints,
        };
      }),
    );

    await analyticsSnapshotRepository.setSnapshot(workspaceId, projectId, cacheKey, velocityData, 300);
    return velocityData;
  },

  /**
   * Aggregates workspace dashboard statistics.
   */
  async getWorkspaceSummary(workspaceId: string | Types.ObjectId): Promise<any> {
    const cacheKey = `workspace_summary:${workspaceId}`;
    const cached = await analyticsSnapshotRepository.getSnapshot(workspaceId, cacheKey);
    if (cached) return cached.data;

    const issues = await IssueModel.find({ workspaceId }).populate('statusId priorityId').exec();

    const summary = {
      total: issues.length,
      open: 0,
      inProgress: 0,
      completed: 0,
      highPriority: 0,
      mediumPriority: 0,
      lowPriority: 0,
      statusDistribution: {} as Record<string, number>,
      priorityDistribution: {} as Record<string, number>,
    };

    issues.forEach((issue) => {
      const status = (issue.statusId as any)?.name || 'Unknown';
      const category = (issue.statusId as any)?.category || 'todo';
      const priority = (issue.priorityId as any)?.name || 'Medium';

      if (category === 'done') summary.completed++;
      else if (category === 'inprogress') summary.inProgress++;
      else summary.open++;

      summary.statusDistribution[status] = (summary.statusDistribution[status] || 0) + 1;
      summary.priorityDistribution[priority] = (summary.priorityDistribution[priority] || 0) + 1;
    });

    await analyticsSnapshotRepository.setSnapshot(workspaceId, null, cacheKey, summary, 180);
    return summary;
  },

  /**
   * Workload calculations list per member.
   */
  async getWorkspaceWorkload(workspaceId: string | Types.ObjectId): Promise<any> {
    const cacheKey = `workload:${workspaceId}`;
    const cached = await analyticsSnapshotRepository.getSnapshot(workspaceId, cacheKey);
    if (cached) return cached.data;

    const workload = await IssueModel.aggregate([
      { $match: { workspaceId: new Types.ObjectId(workspaceId) } },
      {
        $group: {
          _id: '$assigneeId',
          totalIssues: { $sum: 1 },
          totalPoints: { $sum: '$storyPoints' },
          estimatedHours: { $sum: '$estimatedHours' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'assignee',
        },
      },
      { $unwind: { path: '$assignee', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          userId: '$_id',
          username: '$assignee.username',
          firstName: '$assignee.firstName',
          lastName: '$assignee.lastName',
          avatarUrl: '$assignee.avatarUrl',
          totalIssues: 1,
          totalPoints: 1,
          estimatedHours: 1,
        },
      },
    ]).exec();

    await analyticsSnapshotRepository.setSnapshot(workspaceId, null, cacheKey, workload, 300);
    return workload;
  },
};
