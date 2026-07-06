import { Types } from 'mongoose';

import { issueHistoryRepository } from '@/repositories/issueHistory.repository';

export const historyService = {
  async logHistory(
    issueId: Types.ObjectId | string,
    actorUserId: Types.ObjectId | string,
    field: string,
    oldValue: any,
    newValue: any,
    oldValueLabel: string | null = null,
    newValueLabel: string | null = null,
  ): Promise<void> {
    await issueHistoryRepository.create({
      issueId: new Types.ObjectId(issueId),
      actorUserId: new Types.ObjectId(actorUserId),
      field,
      oldValue,
      newValue,
      oldValueLabel,
      newValueLabel,
    });
  },

  async logChanges(
    issueId: Types.ObjectId | string,
    actorUserId: Types.ObjectId | string,
    oldIssue: Record<string, any>,
    newIssue: Record<string, any>,
    labelsResolver?: (field: string, val: any) => Promise<string | null>,
  ): Promise<void> {
    const trackedFields = [
      'title',
      'description',
      'issueType',
      'priorityId',
      'statusId',
      'assigneeId',
      'sprintId',
      'epicId',
      'parentId',
      'storyPoints',
      'originalEstimate',
      'remainingEstimate',
      'startDate',
      'dueDate',
      'environment',
      'version',
      'fixVersion',
      'severity',
      'reproducibility',
    ];

    for (const field of trackedFields) {
      const oldVal = oldIssue[field];
      const newVal = newIssue[field];

      // Safe check for ObjectId / Dates vs raw values
      const oldStr =
        oldVal instanceof Types.ObjectId
          ? oldVal.toString()
          : oldVal instanceof Date
            ? oldVal.toISOString()
            : oldVal;
      const newStr =
        newVal instanceof Types.ObjectId
          ? newVal.toString()
          : newVal instanceof Date
            ? newVal.toISOString()
            : newVal;

      if (oldStr !== newStr && !(oldVal === null && newVal === undefined) && !(oldVal === undefined && newVal === null)) {
        let oldLabel: string | null = null;
        let newLabel: string | null = null;

        if (labelsResolver) {
          oldLabel = await labelsResolver(field, oldVal);
          newLabel = await labelsResolver(field, newVal);
        }

        await this.logHistory(issueId, actorUserId, field, oldVal, newVal, oldLabel, newLabel);
      }
    }
  },
};
