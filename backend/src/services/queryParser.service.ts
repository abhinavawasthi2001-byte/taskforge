import { Types } from 'mongoose';

import { ProjectStatusModel } from '@/models/projectStatus.model';
import { ProjectPriorityModel } from '@/models/projectPriority.model';
import { ProjectLabelModel } from '@/models/projectLabel.model';
import { SprintModel } from '@/models/sprint.model';
import { UserModel } from '@/models/user.model';

export interface ParsedQueryParams {
  filter: Record<string, any>;
  sort: Record<string, number>;
}

export const queryParserService = {
  /**
   * Parses CLI-style filter expressions into MongoDB find queries.
   * Format: `status = "Done" AND priority = High AND assignee = Me`
   */
  async parseQuery(queryString: string, context: { userId: string; projectId: string }): Promise<ParsedQueryParams> {
    const filter: Record<string, any> = { projectId: new Types.ObjectId(context.projectId), isArchived: false };
    const sort: Record<string, number> = { updatedAt: -1 }; // Default sort

    if (!queryString || !queryString.trim()) {
      return { filter, sort };
    }

    // Split sorting clause
    let expressionPart = queryString;
    const orderByMatch = queryString.match(/order\s+by\s+([a-zA-Z0-9_]+)\s+(asc|desc)/i);
    if (orderByMatch) {
      const field = orderByMatch[1];
      const direction = orderByMatch[2].toLowerCase() === 'asc' ? 1 : -1;
      sort[field] = direction;
      expressionPart = queryString.replace(orderByMatch[0], '');
    }

    // Tokenize expression part by splitting terms separated by "AND" / "OR" (Defaulting to AND logic)
    const terms = expressionPart.split(/\s+AND\s+/i);

    for (const term of terms) {
      const match = term.match(/([a-zA-Z0-9_]+)\s*(=|>|<|>=|<=)\s*(.+)/);
      if (!match) continue;

      const field = match[1].trim().toLowerCase();
      const op = match[2];
      let value = match[3].trim().replace(/^['"]|['"]$/g, ''); // strip quotes

      if (field === 'status') {
        const statusDoc = await ProjectStatusModel.findOne({
          projectId: context.projectId,
          name: { $regex: new RegExp(`^${value}$`, 'i') },
        }).exec();
        if (statusDoc) filter.statusId = statusDoc._id;
      }

      else if (field === 'priority') {
        const priorityDoc = await ProjectPriorityModel.findOne({
          projectId: context.projectId,
          name: { $regex: new RegExp(`^${value}$`, 'i') },
        }).exec();
        if (priorityDoc) filter.priorityId = priorityDoc._id;
      }

      else if (field === 'assignee') {
        if (value.toLowerCase() === 'me') {
          filter.assigneeId = new Types.ObjectId(context.userId);
        } else {
          // Resolve assignee by username or email
          const user = await UserModel.findOne({
            $or: [{ username: value }, { email: value }],
          }).exec();
          if (user) filter.assigneeId = user._id;
        }
      }

      else if (field === 'label') {
        const labelDoc = await ProjectLabelModel.findOne({
          projectId: context.projectId,
          name: { $regex: new RegExp(`^${value}$`, 'i') },
        }).exec();
        if (labelDoc) filter.labels = { $in: [labelDoc._id] };
      }

      else if (field === 'sprint') {
        if (value.toLowerCase() === 'current') {
          const activeSprint = await SprintModel.findOne({
            projectId: context.projectId,
            status: 'active',
          }).exec();
          if (activeSprint) filter.sprintId = activeSprint._id;
        } else {
          const sprint = await SprintModel.findOne({
            projectId: context.projectId,
            name: { $regex: new RegExp(`^${value}$`, 'i') },
          }).exec();
          if (sprint) filter.sprintId = sprint._id;
        }
      }

      else if (field === 'created' || field === 'updated') {
        const datePath = field === 'created' ? 'createdAt' : 'updatedAt';
        let compareDate = new Date();

        if (value.toLowerCase() === 'lastweek') {
          compareDate.setDate(compareDate.getDate() - 7);
        } else if (value.toLowerCase() === 'yesterday') {
          compareDate.setDate(compareDate.getDate() - 1);
        } else {
          compareDate = new Date(value);
        }

        if (op === '>') filter[datePath] = { $gt: compareDate };
        else if (op === '<') filter[datePath] = { $lt: compareDate };
        else if (op === '>=') filter[datePath] = { $gte: compareDate };
        else if (op === '<=') filter[datePath] = { $lte: compareDate };
      }
    }

    return { filter, sort };
  },
};
