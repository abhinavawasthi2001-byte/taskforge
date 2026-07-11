import { Types, type PipelineStage } from 'mongoose';

import { BoardModel, type IBoard } from '@/models/board.model';
import { IssueModel, type IIssue } from '@/models/issue.model';
import { IssueCommentModel } from '@/models/issueComment.model';
import { ProjectModel, type IProject } from '@/models/project.model';
import { ReleaseModel, type IRelease } from '@/models/release.model';
import { SprintModel, type ISprint } from '@/models/sprint.model';
import { UserModel } from '@/models/user.model';
import { WorkspaceModel, type IWorkspace } from '@/models/workspace.model';

/**
 * Every cross-entity Global Search query lives here rather than inside
 * each entity's own repository — this is the one place in the codebase
 * that's ALLOWED to read across domains (Project/Board/Sprint/Release/
 * User/Comment), because Global Search is inherently cross-cutting and a
 * read-only concern. Every function takes an already-permission-narrowed
 * id scope (resolved by `search.service.ts` from the requester's actual
 * workspace/project visibility) — this file never decides who can see
 * what, it only ever queries within a scope it's handed. Matching is
 * regex-based (case-insensitive, anchored nowhere), the SAME approach
 * `issue.repository.ts#buildFilterQuery` already uses for its own
 * `search` param — kept consistent rather than introducing `$text` for
 * some entities and regex for others.
 */

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function regex(term: string): RegExp {
  return new RegExp(escapeRegex(term.trim()), 'i');
}

export interface CommentSearchHit {
  _id: Types.ObjectId;
  issueId: Types.ObjectId;
  authorId: Types.ObjectId;
  bodyText: string;
  createdAt: Date;
  issueKey: string;
  issueTitle: string;
  projectId: Types.ObjectId;
}

export const searchRepository = {
  searchWorkspaces(workspaceIds: Types.ObjectId[], term: string, limit: number): Promise<IWorkspace[]> {
    return WorkspaceModel.find({ _id: { $in: workspaceIds }, isArchived: false, name: regex(term) })
      .limit(limit)
      .exec();
  },

  searchProjects(projectIds: Types.ObjectId[], term: string, limit: number): Promise<IProject[]> {
    const pattern = regex(term);
    return ProjectModel.find({
      _id: { $in: projectIds },
      $or: [{ name: pattern }, { key: pattern }, { description: pattern }],
    })
      .limit(limit)
      .exec();
  },

  searchIssues(projectIds: Types.ObjectId[], term: string, limit: number): Promise<IIssue[]> {
    const pattern = regex(term);
    return IssueModel.find({
      projectId: { $in: projectIds },
      isArchived: false,
      $or: [{ key: pattern }, { title: pattern }, { descriptionText: pattern }],
    })
      .sort({ _id: -1 })
      .limit(limit)
      .exec();
  },

  searchBoards(projectIds: Types.ObjectId[], term: string, limit: number): Promise<IBoard[]> {
    return BoardModel.find({ projectId: { $in: projectIds }, isArchived: false, name: regex(term) })
      .limit(limit)
      .exec();
  },

  searchSprints(projectIds: Types.ObjectId[], term: string, limit: number): Promise<ISprint[]> {
    return SprintModel.find({ projectId: { $in: projectIds }, isArchived: false, name: regex(term) })
      .limit(limit)
      .exec();
  },

  searchReleases(projectIds: Types.ObjectId[], term: string, limit: number): Promise<IRelease[]> {
    const pattern = regex(term);
    return ReleaseModel.find({
      projectId: { $in: projectIds },
      $or: [{ name: pattern }, { version: pattern }],
    })
      .limit(limit)
      .exec();
  },

  /** Scoped to one workspace's members ONLY — never a cross-workspace user search, which would let one tenant enumerate another tenant's people. */
  async searchUsers(
    workspaceMemberUserIds: Types.ObjectId[],
    term: string,
    limit: number,
  ): Promise<Array<{ _id: Types.ObjectId; firstName: string; lastName: string; email: string; avatarUrl: string | null }>> {
    const pattern = regex(term);
    return UserModel.find({
      _id: { $in: workspaceMemberUserIds },
      $or: [{ firstName: pattern }, { lastName: pattern }, { email: pattern }, { username: pattern }],
    })
      .select('firstName lastName email avatarUrl')
      .limit(limit)
      .exec();
  },

  /** Aggregates through `issues` to resolve each comment's `projectId` (comments don't carry one directly) so the visibility scope can be applied in the same query rather than fetching-then-filtering in application code. */
  async searchComments(projectIds: Types.ObjectId[], term: string, limit: number): Promise<CommentSearchHit[]> {
    const pipeline: PipelineStage[] = [
      { $match: { isDeleted: false, bodyText: regex(term) } },
      {
        $lookup: {
          from: 'issues',
          localField: 'issueId',
          foreignField: '_id',
          as: 'issue',
        },
      },
      { $unwind: '$issue' },
      { $match: { 'issue.projectId': { $in: projectIds } } },
      { $sort: { _id: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 1,
          issueId: 1,
          authorId: 1,
          bodyText: 1,
          createdAt: 1,
          issueKey: '$issue.key',
          issueTitle: '$issue.title',
          projectId: '$issue.projectId',
        },
      },
    ];
    return IssueCommentModel.aggregate<CommentSearchHit>(pipeline).exec();
  },
};
