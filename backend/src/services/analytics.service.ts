
import { sprintRepository } from '@/repositories/sprint.repository';
import { sprintIssueRepository } from '@/repositories/sprintIssue.repository';
import { IssueModel } from '@/models/issue.model';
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
};
