import { Types } from 'mongoose';

import { IssueModel } from '@/models/issue.model';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { ApiError } from '@/utils/ApiError.util';

export const bulkService = {
  async bulkUpdate(
    issueIds: string[],
    action: 'status' | 'assignee' | 'priority' | 'labels' | 'sprint' | 'archive' | 'delete' | 'watch',
    value: any,
    actorId: string,
  ): Promise<void> {
    if (!issueIds || issueIds.length === 0) {
      throw new ApiError(422, 'issueIds list is required');
    }

    const objIds = issueIds.map((id) => new Types.ObjectId(id));

    if (action === 'status') {
      await IssueModel.updateMany({ _id: { $in: objIds } }, { $set: { statusId: new Types.ObjectId(value) } }).exec();
    }

    else if (action === 'assignee') {
      const assigneeId = value ? new Types.ObjectId(value) : null;
      await IssueModel.updateMany({ _id: { $in: objIds } }, { $set: { assigneeId } }).exec();
    }

    else if (action === 'priority') {
      await IssueModel.updateMany({ _id: { $in: objIds } }, { $set: { priorityId: new Types.ObjectId(value) } }).exec();
    }

    else if (action === 'labels') {
      const labelObjIds = (value as string[]).map((val) => new Types.ObjectId(val));
      await IssueModel.updateMany({ _id: { $in: objIds } }, { $set: { labels: labelObjIds } }).exec();
    }

    else if (action === 'sprint') {
      const sprintId = value ? new Types.ObjectId(value) : null;
      await IssueModel.updateMany({ _id: { $in: objIds } }, { $set: { sprintId } }).exec();
    }

    else if (action === 'archive') {
      await IssueModel.updateMany({ _id: { $in: objIds } }, { $set: { isArchived: value === true } }).exec();
    }

    else if (action === 'delete') {
      await IssueModel.deleteMany({ _id: { $in: objIds } }).exec();
    }

    else if (action === 'watch') {
      const enable = value === true;
      await Promise.all(
        objIds.map((id) => {
          if (enable) {
            return issueWatcherRepository.addWatcher(id.toString(), actorId);
          } else {
            return issueWatcherRepository.removeWatcher(id.toString(), actorId);
          }
        }),
      );
    }
  },
};
