import { Types, type UpdateQuery } from 'mongoose';

import { IssueChecklistModel, type IIssueChecklist } from '@/models/issueChecklist.model';

export const issueChecklistRepository = {
  create(data: Partial<IIssueChecklist>): Promise<IIssueChecklist> {
    return IssueChecklistModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueChecklist | null> {
    return IssueChecklistModel.findById(id).exec();
  },

  listForIssue(issueId: Types.ObjectId | string): Promise<IIssueChecklist[]> {
    return IssueChecklistModel.find({ issueId }).sort({ order: 1, _id: 1 }).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IIssueChecklist>,
  ): Promise<IIssueChecklist | null> {
    return IssueChecklistModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueChecklistModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueChecklistModel.deleteMany({ issueId }).exec();
  },

  /** Batched checklist-progress lookup (done/total items across ALL checklists per issue) — added in Phase 6 to render Kanban cards' "Checklist Progress" without an N+1 query per card. */
  async aggregateProgressForIssues(
    issueIds: (Types.ObjectId | string)[],
  ): Promise<Map<string, { done: number; total: number }>> {
    if (issueIds.length === 0) return new Map();
    const objectIds = issueIds.map((id) => new Types.ObjectId(id));
    const rows = await IssueChecklistModel.aggregate<{
      _id: Types.ObjectId;
      done: number;
      total: number;
    }>([
      { $match: { issueId: { $in: objectIds } } },
      { $unwind: { path: '$items', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$issueId',
          done: { $sum: { $cond: [{ $eq: ['$items.isDone', true] }, 1, 0] } },
          total: { $sum: { $cond: [{ $ifNull: ['$items', false] }, 1, 0] } },
        },
      },
    ]).exec();
    return new Map(rows.map((row) => [row._id.toString(), { done: row.done, total: row.total }]));
  },
};
