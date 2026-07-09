import { Types } from 'mongoose';

import { IssueAttachmentModel, type IIssueAttachment } from '@/models/issueAttachment.model';

export interface AttachmentUploader {
  _id: Types.ObjectId;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface IssueAttachmentWithUploader extends Omit<IIssueAttachment, 'uploadedBy'> {
  uploadedBy: AttachmentUploader;
}

export const issueAttachmentRepository = {
  create(data: Partial<IIssueAttachment>): Promise<IIssueAttachment> {
    return IssueAttachmentModel.create(data);
  },

  findById(id: Types.ObjectId | string): Promise<IIssueAttachment | null> {
    return IssueAttachmentModel.findById(id).exec();
  },

  listForIssue(issueId: Types.ObjectId | string): Promise<IssueAttachmentWithUploader[]> {
    return IssueAttachmentModel.find({ issueId, isLatest: true })
      .sort({ _id: -1 })
      .populate<{ uploadedBy: AttachmentUploader }>('uploadedBy', 'firstName lastName avatarUrl')
      .exec() as unknown as Promise<IssueAttachmentWithUploader[]>;
  },

  /**
   * Every row in a version chain, oldest first — powers the "Version
   * History" panel for one attachment slot. Walks backwards from
   * whichever row id is passed (latest or a historical version) by first
   * resolving the chain's ROOT (the row with `previousVersionId: null`),
   * then fetching every row that points back into that root's chain.
   */
  async listVersionChain(
    attachmentId: Types.ObjectId | string,
  ): Promise<IssueAttachmentWithUploader[]> {
    let current = await IssueAttachmentModel.findById(attachmentId).exec();
    if (!current) return [];

    const chainIds = [current._id];
    while (current?.previousVersionId) {
      current = await IssueAttachmentModel.findById(current.previousVersionId).exec();
      if (current) chainIds.unshift(current._id);
    }

    let latest = await IssueAttachmentModel.findOne({
      previousVersionId: chainIds[chainIds.length - 1],
    }).exec();
    while (latest) {
      chainIds.push(latest._id);
      latest = await IssueAttachmentModel.findOne({ previousVersionId: latest._id }).exec();
    }

    return IssueAttachmentModel.find({ _id: { $in: chainIds } })
      .sort({ _id: 1 })
      .populate<{ uploadedBy: AttachmentUploader }>('uploadedBy', 'firstName lastName avatarUrl')
      .exec() as unknown as Promise<IssueAttachmentWithUploader[]>;
  },

  markSuperseded(id: Types.ObjectId | string): Promise<void> {
    return IssueAttachmentModel.updateOne({ _id: id }, { isLatest: false })
      .exec()
      .then(() => undefined);
  },

  markLatest(id: Types.ObjectId | string): Promise<void> {
    return IssueAttachmentModel.updateOne({ _id: id }, { isLatest: true })
      .exec()
      .then(() => undefined);
  },

  countForIssue(issueId: Types.ObjectId | string): Promise<number> {
    return IssueAttachmentModel.countDocuments({ issueId, isLatest: true }).exec();
  },

  async deleteById(id: Types.ObjectId | string): Promise<void> {
    await IssueAttachmentModel.deleteOne({ _id: id }).exec();
  },

  async deleteAllForIssue(issueId: Types.ObjectId | string): Promise<void> {
    await IssueAttachmentModel.deleteMany({ issueId }).exec();
  },

  /** Re-parents every attachment onto another issue — used by `issue.service.ts#merge`. */
  async reassignIssue(
    fromIssueId: Types.ObjectId | string,
    toIssueId: Types.ObjectId | string,
  ): Promise<void> {
    await IssueAttachmentModel.updateMany({ issueId: fromIssueId }, { issueId: toIssueId }).exec();
  },
};
