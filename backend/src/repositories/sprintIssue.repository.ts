import { Types } from 'mongoose';

import { SprintIssueModel, type ISprintIssue } from '@/models/sprintIssue.model';

export const sprintIssueRepository = {
  async addIssueToSprint(data: {
    sprintId: Types.ObjectId | string;
    issueId: Types.ObjectId | string;
    initialPoints?: number | null;
    addedMidSprint?: boolean;
  }): Promise<ISprintIssue> {
    return SprintIssueModel.findOneAndUpdate(
      { sprintId: data.sprintId, issueId: data.issueId },
      {
        $set: {
          addedMidSprint: data.addedMidSprint ?? false,
          initialPoints: data.initialPoints ?? null,
          finalPoints: data.initialPoints ?? null,
          removedAt: null,
          removedMidSprint: false,
        },
      },
      { upsert: true, new: true },
    ).exec() as Promise<ISprintIssue>;
  },

  async removeIssueFromSprint(
    sprintId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
    removedMidSprint = false,
  ): Promise<void> {
    await SprintIssueModel.updateOne(
      { sprintId, issueId },
      {
        $set: {
          removedAt: new Date(),
          removedMidSprint,
        },
      },
    ).exec();
  },

  async logCompletion(
    sprintId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
    completedAt: Date | null,
    finalPoints?: number | null,
  ): Promise<void> {
    const update: Record<string, any> = { completedAt };
    if (finalPoints !== undefined) {
      update.finalPoints = finalPoints;
    }
    await SprintIssueModel.updateOne({ sprintId, issueId }, { $set: update }).exec();
  },

  findBySprint(sprintId: Types.ObjectId | string): Promise<ISprintIssue[]> {
    return SprintIssueModel.find({ sprintId, removedAt: null }).exec();
  },

  findAllIssuesIncludingRemoved(sprintId: Types.ObjectId | string): Promise<ISprintIssue[]> {
    return SprintIssueModel.find({ sprintId }).exec();
  },

  async deleteBySprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintIssueModel.deleteMany({ sprintId }).exec();
  },
};
