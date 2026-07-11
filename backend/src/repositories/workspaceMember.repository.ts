import { Types, type PipelineStage, type UpdateQuery } from 'mongoose';

import { WorkspaceMemberModel, type IWorkspaceMember } from '@/models/workspaceMember.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface WorkspaceMemberUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

/** Shape returned by the search-aware aggregation below — `userId` resolved to the joined user document. */
export interface WorkspaceMemberWithUser extends Omit<IWorkspaceMember, 'userId'> {
  user: WorkspaceMemberUser;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const workspaceMemberRepository = {
  create(data: {
    workspaceId: Types.ObjectId;
    userId: Types.ObjectId;
    role: IWorkspaceMember['role'];
    invitedBy?: Types.ObjectId | null;
  }): Promise<IWorkspaceMember> {
    return WorkspaceMemberModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IWorkspaceMember | null> {
    return WorkspaceMemberModel.findById(id).exec();
  },

  async findByIdWithUser(id: Types.ObjectId | string): Promise<WorkspaceMemberWithUser | null> {
    const [row] = await WorkspaceMemberModel.aggregate<WorkspaceMemberWithUser>([
      { $match: { _id: new Types.ObjectId(id) } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      {
        $project: {
          workspaceId: 1,
          role: 1,
          status: 1,
          invitedBy: 1,
          joinedAt: 1,
          createdAt: 1,
          updatedAt: 1,
          'user._id': 1,
          'user.firstName': 1,
          'user.lastName': 1,
          'user.email': 1,
          'user.username': 1,
          'user.avatarUrl': 1,
        },
      },
    ]).exec();

    return row ?? null;
  },

  findByWorkspaceAndUser(
    workspaceId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
  ): Promise<IWorkspaceMember | null> {
    return WorkspaceMemberModel.findOne({ workspaceId, userId }).exec();
  },

  /** All workspaceIds a user belongs to — used to scope the workspaces list. */
  async listWorkspaceIdsForUser(userId: Types.ObjectId | string): Promise<Types.ObjectId[]> {
    const rows = await WorkspaceMemberModel.find({ userId }).select('workspaceId').exec();
    return rows.map((row) => row.workspaceId);
  },

  /**
   * Every membership a user holds, unpaginated — bounded by how many
   * workspaces one person can realistically belong to, so a full list
   * (used to resolve "my role" per workspace when listing workspaces) is
   * fine without cursor pagination.
   */
  listForUser(userId: Types.ObjectId | string): Promise<IWorkspaceMember[]> {
    return WorkspaceMemberModel.find({ userId }).exec();
  },

  countForWorkspace(workspaceId: Types.ObjectId | string): Promise<number> {
    return WorkspaceMemberModel.countDocuments({ workspaceId }).exec();
  },

  /**
   * Aggregation (not find+populate) because search runs across the
   * *joined* user's name/email/username — Mongo can't regex-match a
   * populated field with a plain query. Cursor filter + sort run before
   * the $lookup so they still use the (workspaceId, _id) pattern
   * efficiently; the search $match necessarily runs after the join, so a
   * workspace with a huge member list and a very sparse search term
   * will scan more than `limit` rows before filling a page — acceptable
   * at realistic team sizes, not worth a dedicated search index yet.
   */
  async listForWorkspace(
    workspaceId: Types.ObjectId | string,
    options: { cursor?: string; limit: number; search?: string },
  ): Promise<CursorPaginationResult<WorkspaceMemberWithUser>> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          workspaceId: new Types.ObjectId(workspaceId),
          ...buildCursorMatch(options.cursor),
        },
      },
      { $sort: { _id: -1 } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
    ];

    if (options.search) {
      const regex = new RegExp(escapeRegex(options.search.trim()), 'i');
      pipeline.push({
        $match: {
          $or: [
            { 'user.firstName': regex },
            { 'user.lastName': regex },
            { 'user.email': regex },
            { 'user.username': regex },
          ],
        },
      });
    }

    pipeline.push(
      {
        $project: {
          workspaceId: 1,
          role: 1,
          status: 1,
          invitedBy: 1,
          joinedAt: 1,
          createdAt: 1,
          updatedAt: 1,
          'user._id': 1,
          'user.firstName': 1,
          'user.lastName': 1,
          'user.email': 1,
          'user.username': 1,
          'user.avatarUrl': 1,
        },
      },
      { $limit: options.limit + 1 },
    );

    const rows = await WorkspaceMemberModel.aggregate<WorkspaceMemberWithUser>(pipeline).exec();
    return paginateResults(rows, options.limit);
  },

  /**
   * Added in Phase 8 — every active member of one workspace, joined with
   * their user doc, unpaginated. Used by `search.service.ts` to resolve
   * `assignee = "Jane Doe"`-style query-language name lookups against
   * the FULL member list at once (bounded by realistic team size, the
   * same assumption `listForUser`'s own doc comment already makes for
   * "workspaces per user").
   */
  async listAllForWorkspaceWithUsers(
    workspaceId: Types.ObjectId | string,
  ): Promise<WorkspaceMemberWithUser[]> {
    return WorkspaceMemberModel.aggregate<WorkspaceMemberWithUser>([
      { $match: { workspaceId: new Types.ObjectId(workspaceId), status: { $ne: 'suspended' } } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      {
        $project: {
          workspaceId: 1,
          role: 1,
          status: 1,
          'user._id': 1,
          'user.firstName': 1,
          'user.lastName': 1,
          'user.email': 1,
          'user.username': 1,
          'user.avatarUrl': 1,
        },
      },
    ]).exec();
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IWorkspaceMember>,
  ): Promise<IWorkspaceMember | null> {
    return WorkspaceMemberModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await WorkspaceMemberModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForWorkspace(workspaceId: Types.ObjectId | string): Promise<void> {
    await WorkspaceMemberModel.deleteMany({ workspaceId }).exec();
  },
};
