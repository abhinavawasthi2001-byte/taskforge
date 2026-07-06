import { Types, type UpdateQuery } from 'mongoose';

import { BoardModel, type IBoard } from '@/models/board.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

interface ListBoardsFilter {
  projectId: Types.ObjectId | string;
  isArchived?: boolean;
  boardType?: string;
  ownerId?: Types.ObjectId | string;
  search?: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const boardRepository = {
  create(data: Partial<IBoard>): Promise<IBoard> {
    return BoardModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IBoard | null> {
    return BoardModel.findById(id).exec();
  },

  findByIdAndProjectId(
    id: Types.ObjectId | string,
    projectId: Types.ObjectId | string,
  ): Promise<IBoard | null> {
    return BoardModel.findOne({ _id: id, projectId }).exec();
  },

  async list(
    filter: ListBoardsFilter,
    cursor: string | undefined,
    limit: number,
  ): Promise<CursorPaginationResult<IBoard>> {
    const clauses: Record<string, unknown>[] = [{ projectId: new Types.ObjectId(filter.projectId) }];

    if (filter.isArchived !== undefined) clauses.push({ isArchived: filter.isArchived });
    if (filter.boardType) clauses.push({ boardType: filter.boardType });
    if (filter.ownerId) clauses.push({ ownerId: new Types.ObjectId(filter.ownerId) });
    if (filter.search) {
      clauses.push({ name: new RegExp(escapeRegex(filter.search.trim()), 'i') });
    }

    const query = clauses.length === 1 ? clauses[0] : { $and: clauses };
    const cursorMatch = buildCursorMatch(cursor);

    const merged =
      Object.keys(cursorMatch).length > 0
        ? { $and: [...(clauses.length > 1 ? [(query as { $and: unknown[] }).$and] : [query]), cursorMatch].flat() }
        : query;

    const rows = await BoardModel.find(merged).sort({ _id: -1 }).limit(limit + 1).exec();
    return paginateResults(rows, limit);
  },

  updateById(id: Types.ObjectId | string, update: UpdateQuery<IBoard>): Promise<IBoard | null> {
    return BoardModel.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await BoardModel.deleteOne({ _id: id }).exec();
  },

  countByProject(projectId: Types.ObjectId | string): Promise<number> {
    return BoardModel.countDocuments({ projectId, isArchived: false }).exec();
  },
};
