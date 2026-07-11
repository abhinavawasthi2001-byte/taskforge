import { Types, type UpdateQuery } from 'mongoose';

import type { SprintStatus } from '@/constants/sprint.constants';
import { SprintModel, type ISprint } from '@/models/sprint.model';

export const sprintRepository = {
  create(data: Partial<ISprint>): Promise<ISprint> {
    return SprintModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<ISprint | null> {
    return SprintModel.findById(id).exec();
  },

  /** The one sprint currently `active` on a board, if any — enforced uniquely at the DB level too, see the model's partial index. */
  findActiveForBoard(boardId: Types.ObjectId | string): Promise<ISprint | null> {
    return SprintModel.findOne({ boardId, status: 'active' }).exec();
  },

  listForBoard(
    boardId: Types.ObjectId | string,
    options: { includeArchived?: boolean; status?: SprintStatus } = {},
  ): Promise<ISprint[]> {
    const query: Record<string, unknown> = { boardId };
    if (!options.includeArchived) query.isArchived = false;
    if (options.status) query.status = options.status;
    return SprintModel.find(query).sort({ order: -1 }).exec();
  },

  /** Added in Phase 8 — bulk fetch across many projects so `search.service.ts` can resolve `sprint = "..."` / `sprint = Current` query-language tokens in one query instead of one per project. */
  listForProjects(projectIds: (Types.ObjectId | string)[]): Promise<ISprint[]> {
    return SprintModel.find({ projectId: { $in: projectIds } }).exec();
  },

  countForBoard(boardId: Types.ObjectId | string): Promise<number> {
    return SprintModel.countDocuments({ boardId, isArchived: false }).exec();
  },

  /** Most recently completed sprints for a board — powers the velocity trend chart's fallback when `SprintVelocity` rows are sparse. */
  listCompletedForBoard(boardId: Types.ObjectId | string, limit: number): Promise<ISprint[]> {
    return SprintModel.find({ boardId, status: 'completed' })
      .sort({ completedAt: -1 })
      .limit(limit)
      .exec();
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<ISprint>): Promise<ISprint | null> {
    return SprintModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await SprintModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForBoard(boardId: Types.ObjectId | string): Promise<void> {
    await SprintModel.deleteMany({ boardId }).exec();
  },
};
