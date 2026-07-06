import { Types } from 'mongoose';

import { IssueModel } from '@/models/issue.model';
import { ProjectModel } from '@/models/project.model';
import { BoardModel } from '@/models/board.model';
import { SprintModel } from '@/models/sprint.model';
import { NoteModel } from '@/models/note.model';
import { projectMemberRepository } from '@/repositories/projectMember.repository';

export interface GlobalSearchResult {
  issues: any[];
  projects: any[];
  boards: any[];
  sprints: any[];
  notes: any[];
}

export const searchService = {
  /**
   * Unified search indexing matching project permissions.
   */
  async globalSearch(
    userId: string,
    workspaceId: string,
    queryText: string,
  ): Promise<GlobalSearchResult> {
    if (!queryText || !queryText.trim()) {
      return { issues: [], projects: [], boards: [], sprints: [], notes: [] };
    }

    const regex = new RegExp(queryText, 'i');

    // 1. Resolve projects this user belongs to in this workspace
    const projectMemberships = await projectMemberRepository.listForUserInWorkspace(userId, workspaceId);
    const accessibleProjectIds = projectMemberships.map((m: any) => m.projectId);

    // 2. Query Issues
    const issues = await IssueModel.find({
      projectId: { $in: accessibleProjectIds },
      isArchived: false,
      $or: [{ title: regex }, { description: regex }, { key: regex }],
    })
      .limit(10)
      .populate('statusId', 'name color')
      .populate('assigneeId', 'firstName lastName avatarUrl')
      .exec();

    // 3. Query Projects
    const projects = await ProjectModel.find({
      _id: { $in: accessibleProjectIds },
      isArchived: false,
      $or: [{ name: regex }, { key: regex }, { description: regex }],
    })
      .limit(5)
      .exec();

    // 4. Query Boards
    const boards = await BoardModel.find({
      projectId: { $in: accessibleProjectIds },
      isArchived: false,
      name: regex,
    })
      .limit(5)
      .exec();

    // 5. Query Sprints
    const sprints = await SprintModel.find({
      projectId: { $in: accessibleProjectIds },
      isArchived: false,
      $or: [{ name: regex }, { goal: regex }],
    })
      .limit(5)
      .exec();

    // 6. Query Notes
    const notes = await NoteModel.find({
      userId: new Types.ObjectId(userId),
      $or: [{ title: regex }, { content: regex }],
    })
      .limit(5)
      .exec();

    return {
      issues,
      projects,
      boards,
      sprints,
      notes,
    };
  },
};
