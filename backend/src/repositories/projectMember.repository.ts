import { Types, type PipelineStage, type UpdateQuery } from 'mongoose';

import { ProjectMemberModel, type IProjectMember } from '@/models/projectMember.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export interface ProjectMemberUser {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatarUrl: string | null;
}

/** Shape returned by the search-aware aggregation below — `userId` resolved to the joined user document. */
export interface ProjectMemberWithUser extends Omit<IProjectMember, 'userId'> {
  user: ProjectMemberUser;
}

const PROJECTION = {
  projectId: 1,
  role: 1,
  status: 1,
  isFavorite: 1,
  isPinned: 1,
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
} as const;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const projectMemberRepository = {
  create(data: {
    projectId: Types.ObjectId;
    workspaceId: Types.ObjectId;
    userId: Types.ObjectId;
    role: IProjectMember['role'];
    invitedBy?: Types.ObjectId | null;
  }): Promise<IProjectMember> {
    return ProjectMemberModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IProjectMember | null> {
    return ProjectMemberModel.findById(id).exec();
  },

  findByProjectAndUser(
    projectId: Types.ObjectId | string,
    userId: Types.ObjectId | string,
  ): Promise<IProjectMember | null> {
    return ProjectMemberModel.findOne({ projectId, userId }).exec();
  },

  /** Every membership a user holds across projects in one workspace — bounded, no pagination needed (see workspaceMemberRepository.listForUser). */
  listForUserInWorkspace(
    userId: Types.ObjectId | string,
    workspaceId: Types.ObjectId | string,
  ): Promise<IProjectMember[]> {
    return ProjectMemberModel.find({ userId, workspaceId }).exec();
  },

  countForProject(projectId: Types.ObjectId | string): Promise<number> {
    return ProjectMemberModel.countDocuments({ projectId }).exec();
  },

  async findByIdWithUser(id: Types.ObjectId | string): Promise<ProjectMemberWithUser | null> {
    const [row] = await ProjectMemberModel.aggregate<ProjectMemberWithUser>([
      { $match: { _id: new Types.ObjectId(id) } },
      { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: PROJECTION },
    ]).exec();

    return row ?? null;
  },

  /**
   * Aggregation (not find+populate) because search matches the *joined*
   * user's name/email/username — same reasoning as
   * workspaceMemberRepository.listForWorkspace in Phase 3.
   */
  async listForProject(
    projectId: Types.ObjectId | string,
    options: { cursor?: string; limit: number; search?: string },
  ): Promise<CursorPaginationResult<ProjectMemberWithUser>> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          projectId: new Types.ObjectId(projectId),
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

    pipeline.push({ $project: PROJECTION }, { $limit: options.limit + 1 });

    const rows = await ProjectMemberModel.aggregate<ProjectMemberWithUser>(pipeline).exec();
    return paginateResults(rows, options.limit);
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IProjectMember>,
  ): Promise<IProjectMember | null> {
    return ProjectMemberModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await ProjectMemberModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForProject(projectId: Types.ObjectId | string): Promise<void> {
    await ProjectMemberModel.deleteMany({ projectId }).exec();
  },

  /** Phase 9 (additive): every active member's userId — the audience for sprint/release fan-out notifications. */
  async listUserIdsForProject(projectId: Types.ObjectId | string): Promise<string[]> {
    const rows = await ProjectMemberModel.find({ projectId, status: { $ne: 'suspended' } })
      .select('userId')
      .exec();
    return rows.map((row) => row.userId.toString());
  },
};
