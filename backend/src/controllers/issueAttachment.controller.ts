import type { Request, Response } from 'express';

import { issueAttachmentService } from '@/services/issueAttachment.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

function requireAuth(req: Request): NonNullable<Request['auth']> {
  if (!req.auth) {
    throw new ApiError(401, 'Authentication required');
  }
  return req.auth;
}

function requireIssue(req: Request): NonNullable<Request['issue']> {
  if (!req.issue) {
    throw new ApiError(500, 'Route is missing requireIssueAccess middleware');
  }
  return req.issue;
}

/** POST /api/issues/:id/attachments */
export async function uploadAttachment(req: Request, res: Response): Promise<void> {
  const auth = requireAuth(req);
  const issue = requireIssue(req);
  if (!req.file) {
    throw new ApiError(400, 'No file provided');
  }
  const replaces = (req.body as { replacesAttachmentId?: string } | undefined)
    ?.replacesAttachmentId;
  const attachment = await issueAttachmentService.upload(
    issue.id,
    auth.userId,
    {
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
      originalname: req.file.originalname,
      size: req.file.size,
    },
    replaces,
  );
  sendSuccess(res, { statusCode: 201, message: 'Attachment uploaded', data: { attachment } });
}

/** GET /api/issues/:id/attachments */
export async function listAttachments(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  const attachments = await issueAttachmentService.list(issue.id);
  sendSuccess(res, { message: 'Attachments fetched', data: { attachments } });
}

/** GET /api/issues/attachments/:id/versions */
export async function listAttachmentVersions(req: Request, res: Response): Promise<void> {
  const versions = await issueAttachmentService.listVersionHistory(req.params.id as string);
  sendSuccess(res, { message: 'Attachment versions fetched', data: { versions } });
}

/** DELETE /api/issues/attachments/:id */
export async function deleteAttachment(req: Request, res: Response): Promise<void> {
  const issue = requireIssue(req);
  await issueAttachmentService.remove(req.params.id as string, issue.id);
  sendSuccess(res, { message: 'Attachment deleted' });
}
