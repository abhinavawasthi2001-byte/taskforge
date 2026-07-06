import { Types } from 'mongoose';

import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { activityService } from '@/services/activity.service';
import { storageService } from '@/services/storage.service';
import { ApiError } from '@/utils/ApiError.util';
import type { IIssueAttachment } from '@/models/issueAttachment.model';

export const attachmentService = {
  async uploadAttachment(
    issueId: Types.ObjectId | string,
    commentId: Types.ObjectId | string | null,
    uploaderId: Types.ObjectId | string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
  ): Promise<IIssueAttachment> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    // 1. Save buffer using storageService
    const stored = await storageService.saveAttachment(file.buffer, file.originalname, file.mimetype);

    // 2. Scan same-named attachments in the issue to determine version hierarchy
    const existing = await issueAttachmentRepository.listForIssue(issueId);
    const match = existing.find((a) => a.filename === file.originalname);

    let version = 1;
    let originalAttachmentId: Types.ObjectId | null = null;

    if (match) {
      version = match.version + 1;
      originalAttachmentId = match.originalAttachmentId || match._id;
    }

    // 3. Create attachment database record
    const attachment = await issueAttachmentRepository.create({
      issueId: new Types.ObjectId(issueId),
      commentId: commentId ? new Types.ObjectId(commentId) : null,
      uploaderId: new Types.ObjectId(uploaderId),
      filename: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      fileUrl: stored.url,
      storageKey: stored.storageKey,
      version,
      originalAttachmentId,
    });

    // 4. Log activity
    await activityService.logActivity(
      issueId,
      issue.workspaceId,
      issue.projectId,
      uploaderId,
      'attachment.added',
      {
        attachmentId: attachment._id.toString(),
        filename: attachment.filename,
        version,
      },
    );

    return attachment;
  },

  async deleteAttachment(
    attachmentId: Types.ObjectId | string,
    actorUserId: Types.ObjectId | string,
  ): Promise<void> {
    const attachment = await issueAttachmentRepository.findById(attachmentId);
    if (!attachment) {
      throw new ApiError(404, 'Attachment not found');
    }

    const issue = await issueRepository.findById(attachment.issueId);

    // 1. Purge from storage
    await storageService.deleteAttachment(attachment.storageKey);

    // 2. Remove metadata record from DB
    await issueAttachmentRepository.deleteById(attachmentId);

    // 3. Log activity
    if (issue) {
      await activityService.logActivity(
        attachment.issueId,
        issue.workspaceId,
        issue.projectId,
        actorUserId,
        'attachment.deleted',
        {
          filename: attachment.filename,
        },
      );
    }
  },
};
