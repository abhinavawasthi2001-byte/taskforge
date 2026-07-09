import { Types } from 'mongoose';

import type { IssueChecklistDto } from '@/interfaces/issue.interface';
import type { IChecklistItem } from '@/models/issueChecklist.model';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { emitToIssue } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { toIssueChecklistDto } from '@/utils/issueMapper.util';
import type {
  AddChecklistItemInput,
  UpdateChecklistInput,
  UpdateChecklistItemInput,
} from '@/validators/issue.validators';

/**
 * Items are embedded subdocuments (see `issueChecklist.model.ts`), so
 * add/update/reorder all follow the same read-mutate-write shape below
 * rather than atomic `$push`/array-filter updates — checklists are
 * small (dozens of items at most) and edited by one person at a time in
 * practice, so the simplicity is worth the (very small) race window.
 */
async function loadOwning(checklistId: string): Promise<{
  checklist: NonNullable<Awaited<ReturnType<typeof issueChecklistRepository.findById>>>;
}> {
  const checklist = await issueChecklistRepository.findById(checklistId);
  if (!checklist) {
    throw new ApiError(404, 'Checklist not found');
  }
  return { checklist };
}

export const issueChecklistService = {
  async list(issueId: string): Promise<IssueChecklistDto[]> {
    const rows = await issueChecklistRepository.listForIssue(issueId);
    return rows.map(toIssueChecklistDto);
  },

  async create(issueId: string, actorUserId: string, title: string): Promise<IssueChecklistDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }
    const existing = await issueChecklistRepository.listForIssue(issueId);
    const checklist = await issueChecklistRepository.create({
      issueId: issue._id,
      title,
      order: existing.length,
      items: [],
      createdBy: new Types.ObjectId(actorUserId),
    });
    emitToIssue(issueId, 'issue:checklist_added', { checklistId: checklist._id.toString() });
    return toIssueChecklistDto(checklist);
  },

  async update(checklistId: string, input: UpdateChecklistInput): Promise<IssueChecklistDto> {
    const updated = await issueChecklistRepository.updateById(checklistId, input);
    if (!updated) {
      throw new ApiError(404, 'Checklist not found');
    }
    emitToIssue(updated.issueId.toString(), 'issue:checklist_updated', { checklistId });
    return toIssueChecklistDto(updated);
  },

  async remove(checklistId: string): Promise<void> {
    const { checklist } = await loadOwning(checklistId);
    await issueChecklistRepository.deleteById(checklistId);
    emitToIssue(checklist.issueId.toString(), 'issue:checklist_removed', { checklistId });
  },

  async addItem(checklistId: string, input: AddChecklistItemInput): Promise<IssueChecklistDto> {
    const { checklist } = await loadOwning(checklistId);
    const item = {
      _id: new Types.ObjectId(),
      text: input.text,
      isDone: false,
      order: checklist.items.length,
      parentItemId: input.parentItemId ? new Types.ObjectId(input.parentItemId) : null,
      completedBy: null,
      completedAt: null,
    } as IChecklistItem;

    const updated = await issueChecklistRepository.updateById(checklistId, {
      items: [...checklist.items, item],
    });
    if (!updated) {
      throw new ApiError(404, 'Checklist not found');
    }
    emitToIssue(checklist.issueId.toString(), 'issue:checklist_item_added', { checklistId });
    return toIssueChecklistDto(updated);
  },

  async updateItem(
    checklistId: string,
    itemId: string,
    actorUserId: string,
    input: UpdateChecklistItemInput,
  ): Promise<IssueChecklistDto> {
    const { checklist } = await loadOwning(checklistId);
    const items = checklist.items.map((item) => {
      if (item._id.toString() !== itemId) return item;
      // `.toObject()` — spreading the subdocument directly (`{ ...item }`) silently drops
      // `_id` and every other accessor-backed field, since Mongoose exposes them via
      // getters rather than own enumerable properties.
      const plain = (item as unknown as { toObject: () => IChecklistItem }).toObject();
      const next: IChecklistItem = { ...plain };
      if (input.text !== undefined) next.text = input.text;
      if (input.order !== undefined) next.order = input.order;
      if (input.isDone !== undefined) {
        next.isDone = input.isDone;
        next.completedBy = input.isDone ? new Types.ObjectId(actorUserId) : null;
        next.completedAt = input.isDone ? new Date() : null;
      }
      return next;
    });

    if (!items.some((item) => item._id.toString() === itemId)) {
      throw new ApiError(404, 'Checklist item not found');
    }

    const updated = await issueChecklistRepository.updateById(checklistId, { items });
    if (!updated) {
      throw new ApiError(404, 'Checklist not found');
    }
    emitToIssue(checklist.issueId.toString(), 'issue:checklist_item_updated', {
      checklistId,
      itemId,
    });
    return toIssueChecklistDto(updated);
  },

  async removeItem(checklistId: string, itemId: string): Promise<IssueChecklistDto> {
    const { checklist } = await loadOwning(checklistId);
    const items = checklist.items.filter(
      (item) => item._id.toString() !== itemId && item.parentItemId?.toString() !== itemId,
    );
    const updated = await issueChecklistRepository.updateById(checklistId, { items });
    if (!updated) {
      throw new ApiError(404, 'Checklist not found');
    }
    emitToIssue(checklist.issueId.toString(), 'issue:checklist_item_removed', {
      checklistId,
      itemId,
    });
    return toIssueChecklistDto(updated);
  },
};
