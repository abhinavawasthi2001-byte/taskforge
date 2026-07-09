import { Types } from 'mongoose';

import { ISSUE_RELATION_INVERSE, type IssueRelationType } from '@/constants/issue.constants';
import type { IssueRelationDto } from '@/interfaces/issue.interface';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueRelationRepository } from '@/repositories/issueRelation.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { emitToIssue } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { toIssueRelationDto } from '@/utils/issueMapper.util';

export const issueRelationService = {
  async list(issueId: string): Promise<IssueRelationDto[]> {
    const rows = await issueRelationRepository.listForIssue(issueId);
    return rows.map(toIssueRelationDto);
  },

  /** Creates the relation AND its inverse on the other issue in one call — see `ISSUE_RELATION_INVERSE`. */
  async create(
    issueId: string,
    actorUserId: string,
    relatedIssueId: string,
    type: IssueRelationType,
  ): Promise<IssueRelationDto> {
    if (issueId === relatedIssueId) {
      throw new ApiError(422, 'An issue cannot relate to itself');
    }
    const [issue, relatedIssue] = await Promise.all([
      issueRepository.findById(issueId),
      issueRepository.findById(relatedIssueId),
    ]);
    if (!issue || !relatedIssue) {
      throw new ApiError(404, 'Issue not found');
    }

    const existing = await issueRelationRepository.find(issueId, relatedIssueId, type);
    if (existing) {
      throw new ApiError(409, 'This relation already exists');
    }

    const actor = new Types.ObjectId(actorUserId);
    const [relation] = await Promise.all([
      issueRelationRepository.create({
        issueId: issue._id,
        relatedIssueId: relatedIssue._id,
        type,
        createdBy: actor,
      }),
      issueRelationRepository.create({
        issueId: relatedIssue._id,
        relatedIssueId: issue._id,
        type: ISSUE_RELATION_INVERSE[type],
        createdBy: actor,
      }),
    ]);

    await Promise.all([
      issueActivityRepository.log({
        issueId: issue._id,
        actorUserId: actor,
        action: 'issue.relation_added',
        metadata: { type, relatedKey: relatedIssue.key },
      }),
      issueActivityRepository.log({
        issueId: relatedIssue._id,
        actorUserId: actor,
        action: 'issue.relation_added',
        metadata: { type: ISSUE_RELATION_INVERSE[type], relatedKey: issue.key },
      }),
    ]);

    emitToIssue(issueId, 'issue:relation_added', { issueId, relatedIssueId, type });
    emitToIssue(relatedIssueId, 'issue:relation_added', {
      issueId: relatedIssueId,
      relatedIssueId: issueId,
      type: ISSUE_RELATION_INVERSE[type],
    });

    const rows = await issueRelationRepository.listForIssue(issueId);
    const created = rows.find((row) => row._id.toString() === relation._id.toString());
    if (!created) {
      throw new ApiError(500, 'Failed to load created relation');
    }
    return toIssueRelationDto(created);
  },

  /** Removes both halves of the pair — a relation only ever exists as a matched inverse pair, never one-sided. */
  async remove(issueId: string, relationId: string): Promise<void> {
    const rows = await issueRelationRepository.listForIssue(issueId);
    const relation = rows.find((row) => row._id.toString() === relationId);
    if (!relation) {
      throw new ApiError(404, 'Relation not found');
    }

    await issueRelationRepository.deletePair(issueId, relation.relatedIssue._id);
    emitToIssue(issueId, 'issue:relation_removed', { issueId, relationId });
    emitToIssue(relation.relatedIssue._id.toString(), 'issue:relation_removed', {
      issueId: relation.relatedIssue._id.toString(),
    });
  },
};
