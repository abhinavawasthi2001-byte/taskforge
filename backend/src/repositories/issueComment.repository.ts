import { Types, type UpdateQuery } from 'mongoose';

import { IssueCommentModel, type IIssueComment } from '@/models/issueComment.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface IssueCommentAuthor {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface IssueCommentWithAuthor extends Omit<IIssueComment, 'authorId'> {
  authorId: IssueCommentAuthor;
}

const AUTHOR_FIELDS = 'firstName lastName avatarUrl';

export const issueCommentRepository = {
  create(data: Partial<IIssueComment>): Promise<IIssueComment> {
    return IssueCommentModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueComment | null> {
    return IssueCommentModel.findById(id).exec();
  },

  async listForIssue(
    issueId: Types.ObjectId | string,
    options: { cursor?: string; limit: number },
  ): Promise<CursorPaginationResult<IssueCommentWithAuthor>> {
    const rows = await IssueCommentModel.find({
      issueId,
      isDeleted: false,
      ...buildCursorMatch(options.cursor),
    })
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .populate<{ authorId: IssueCommentAuthor }>('authorId', AUTHOR_FIELDS)
      .exec();

    return paginateResults(rows, options.limit);
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IIssueComment>,
  ): Promise<IIssueComment | null> {
    return IssueCommentModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  countForIssue(issueId: Types.ObjectId | string): Promise<number> {
    return IssueCommentModel.countDocuments({ issueId, isDeleted: false }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueCommentModel.deleteMany({ issueId }).exec();
  },

  /** Re-parents every comment onto another issue — used by `issue.service.ts#merge`. */
  async reassignIssue(
    fromIssueId: Types.ObjectId | string,
    toIssueId: Types.ObjectId | string,
  ): Promise<void> {
    await IssueCommentModel.updateMany({ issueId: fromIssueId }, { issueId: toIssueId }).exec();
  },
};
