import type { Types, UpdateQuery } from 'mongoose';

import {
  WorkspaceInvitationModel,
  type IWorkspaceInvitation,
} from '@/models/workspaceInvitation.model';
import {
  buildCursorMatch,
  paginateResults,
  type CursorPaginationResult,
} from '@/utils/cursorPagination.util';

export const workspaceInvitationRepository = {
  create(data: {
    workspaceId: Types.ObjectId;
    email: string;
    role: IWorkspaceInvitation['role'];
    invitedBy: Types.ObjectId;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<IWorkspaceInvitation> {
    return WorkspaceInvitationModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IWorkspaceInvitation | null> {
    return WorkspaceInvitationModel.findById(id).exec();
  },

  findByTokenHash(tokenHash: string): Promise<IWorkspaceInvitation | null> {
    return WorkspaceInvitationModel.findOne({ tokenHash }).exec();
  },

  findPendingByWorkspaceAndEmail(
    workspaceId: Types.ObjectId | string,
    email: string,
  ): Promise<IWorkspaceInvitation | null> {
    return WorkspaceInvitationModel.findOne({
      workspaceId,
      email: email.toLowerCase(),
      status: 'pending',
    }).exec();
  },

  async listForWorkspace(
    workspaceId: Types.ObjectId | string,
    options: {
      cursor?: string;
      limit: number;
      status?: IWorkspaceInvitation['status'];
      search?: string;
    },
  ): Promise<CursorPaginationResult<IWorkspaceInvitation>> {
    const query: Record<string, unknown> = {
      workspaceId,
      ...buildCursorMatch(options.cursor),
    };

    if (options.status) {
      query.status = options.status;
    }
    if (options.search) {
      query.email = { $regex: options.search.trim(), $options: 'i' };
    }

    const rows = await WorkspaceInvitationModel.find(query)
      .sort({ _id: -1 })
      .limit(options.limit + 1)
      .exec();

    return paginateResults(rows, options.limit);
  },

  updateById(
    id: Types.ObjectId | string,
    update: UpdateQuery<IWorkspaceInvitation>,
  ): Promise<IWorkspaceInvitation | null> {
    return WorkspaceInvitationModel.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    }).exec();
  },
};
