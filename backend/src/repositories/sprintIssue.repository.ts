import { Types } from 'mongoose';

import { SprintIssueModel, type ISprintIssue } from '@/models/sprintIssue.model';

export const sprintIssueRepository = {
  findActiveMembership(
    sprintId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<ISprintIssue | null> {
    return SprintIssueModel.findOne({ sprintId, issueId, removedAt: null }).exec();
  },

  /** Current (not-yet-removed) membership rows for a sprint — the sprint's live issue set. */
  listActiveForSprint(sprintId: Types.ObjectId | string): Promise<ISprintIssue[]> {
    return SprintIssueModel.find({ sprintId, removedAt: null }).exec();
  },

  listIssueIdsForSprint(sprintId: Types.ObjectId | string): Promise<Types.ObjectId[]> {
    return SprintIssueModel.find({ sprintId, removedAt: null })
      .distinct('issueId')
      .exec() as unknown as Promise<Types.ObjectId[]>;
  },

  /** Full membership history (including removed rows) — reconstructs a burndown/burnup's scope-over-time. */
  listAllForSprint(sprintId: Types.ObjectId | string): Promise<ISprintIssue[]> {
    return SprintIssueModel.find({ sprintId }).exec();
  },

  /** Adds an issue to a sprint, or re-activates a prior membership row (see the model's doc comment on upsert-not-reinsert). */
  addOrReactivate(
    sprintId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
    projectId: Types.ObjectId | string,
  ): Promise<ISprintIssue> {
    return SprintIssueModel.findOneAndUpdate(
      { sprintId, issueId },
      { $set: { projectId, addedAt: new Date(), removedAt: null } },
      { new: true, upsert: true },
    ).exec() as Promise<ISprintIssue>;
  },

  async markRemoved(
    sprintId: Types.ObjectId | string,
    issueId: Types.ObjectId | string,
  ): Promise<void> {
    await SprintIssueModel.updateOne(
      { sprintId, issueId, removedAt: null },
      { $set: { removedAt: new Date() } },
    ).exec();
  },

  /** Stamps the commit-time snapshot on every currently active row when a sprint starts — see `sprint.service.ts#start`. */
  async commitSnapshot(
    sprintId: Types.ObjectId | string,
    snapshots: { issueId: Types.ObjectId; storyPoints: number | null }[],
  ): Promise<void> {
    await Promise.all(
      snapshots.map(({ issueId, storyPoints }) =>
        SprintIssueModel.updateOne(
          { sprintId, issueId, removedAt: null },
          { $set: { committedAtStart: true, storyPointsAtCommit: storyPoints } },
        ).exec(),
      ),
    );
  },

  async deleteAllForSprint(sprintId: Types.ObjectId | string): Promise<void> {
    await SprintIssueModel.deleteMany({ sprintId }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await SprintIssueModel.deleteMany({ issueId }).exec();
  },
};
