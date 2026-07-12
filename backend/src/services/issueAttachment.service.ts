import { Types } from 'mongoose';

import type { IssueAttachmentDto } from '@/interfaces/issue.interface';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { issueNotificationsService } from '@/services/issueNotifications.service';
import { storageService } from '@/services/storage.service';
import { emitToIssue, emitToProject } from '@/socket/socketManager';
import { ApiError } from '@/utils/ApiError.util';
import { toIssueAttachmentDto } from '@/utils/issueMapper.util';

interface UploadedFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
}

async function loadWithUploader(
  attachmentId: Types.ObjectId,
  issueId: string,
): Promise<IssueAttachmentDto> {
  const rows = await issueAttachmentRepository.listForIssue(issueId);
  const row = rows.find((candidate) => candidate._id.toString() === attachmentId.toString());
  if (!row) {
    throw new ApiError(500, 'Failed to load uploaded attachment');
  }
  return toIssueAttachmentDto(row);
}

export const issueAttachmentService = {
  /**
   * `replacesAttachmentId`, when given, chains this upload onto an
   * existing "slot" as a new version instead of a brand-new attachment
   * — see `IssueAttachment`'s doc comment for the supersession model.
   */
  async upload(
    issueId: string,
    uploaderId: string,
    file: UploadedFile,
    replacesAttachmentId?: string,
  ): Promise<IssueAttachmentDto> {
    const issue = await issueRepository.findById(issueId);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    let previousVersion = null;
    if (replacesAttachmentId) {
      previousVersion = await issueAttachmentRepository.findById(replacesAttachmentId);
      if (!previousVersion || previousVersion.issueId.toString() !== issueId) {
        throw new ApiError(404, 'Attachment to replace not found on this issue');
      }
      await issueAttachmentRepository.markSuperseded(replacesAttachmentId);
    }

    const stored = await storageService.saveIssueAttachment(file.buffer, file.originalname);
    const attachment = await issueAttachmentRepository.create({
      issueId: issue._id,
      uploadedBy: new Types.ObjectId(uploaderId),
      fileName: file.originalname,
      fileUrl: stored.url,
      storageKey: stored.storageKey,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      previousVersionId: previousVersion ? previousVersion._id : null,
      isLatest: true,
    });

    if (!previousVersion) {
      await issueRepository.incrementCounters(issueId, { attachmentCount: 1 });
    }

    await issueActivityRepository.log({
      issueId: issue._id,
      actorUserId: new Types.ObjectId(uploaderId),
      action: 'issue.attachment_added',
      metadata: { fileName: file.originalname },
    });

    emitToIssue(issueId, 'issue:attachment_added', { attachmentId: attachment._id.toString() });
    emitToProject(issue.projectId.toString(), 'issue:attachment_added', { issueId });

    // Phase 9: unified activity feed row (feed-worthy, not inbox-worthy).
    await issueNotificationsService.onAttachmentUploaded(issue, uploaderId, file.originalname);

    return loadWithUploader(attachment._id, issueId);
  },

  async list(issueId: string): Promise<IssueAttachmentDto[]> {
    const rows = await issueAttachmentRepository.listForIssue(issueId);
    return rows.map(toIssueAttachmentDto);
  },

  /** Every row sharing the version chain, oldest first — powers the "Version History" panel. */
  async listVersionHistory(attachmentId: string): Promise<IssueAttachmentDto[]> {
    const rows = await issueAttachmentRepository.listVersionChain(attachmentId);
    return rows.map(toIssueAttachmentDto);
  },

  /** Promotes the previous version back to `isLatest` when the current one is removed, so the slot doesn't just disappear from the visible list. */
  async remove(attachmentId: string, issueId: string): Promise<void> {
    const attachment = await issueAttachmentRepository.findById(attachmentId);
    if (!attachment || attachment.issueId.toString() !== issueId) {
      throw new ApiError(404, 'Attachment not found');
    }

    await storageService.deleteIssueAttachment(attachment.storageKey).catch(() => undefined);
    await issueAttachmentRepository.deleteById(attachmentId);

    if (attachment.isLatest) {
      if (attachment.previousVersionId) {
        await issueAttachmentRepository.markLatest(attachment.previousVersionId);
      } else {
        await issueRepository.incrementCounters(issueId, { attachmentCount: -1 });
      }
    }

    emitToIssue(issueId, 'issue:attachment_removed', { attachmentId });
  },
};
