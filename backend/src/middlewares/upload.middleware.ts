import multer from 'multer';

import { env } from '@/config/env.config';
import {
  ISSUE_ATTACHMENT_MIME_TYPES,
  MAX_ISSUE_ATTACHMENT_SIZE_BYTES,
} from '@/constants/issue.constants';
import { ApiError } from '@/utils/ApiError.util';

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Memory storage: the file arrives as a buffer that `storageService`
 * routes to the configured driver (local disk in dev, Cloudinary in
 * production) — multer itself never decides where files live.
 */
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxAvatarSizeBytes, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(new ApiError(415, 'Avatar must be a JPEG, PNG or WebP image'));
      return;
    }
    callback(null, true);
  },
});

/** Issue attachments (Phase 5) accept a much broader set of file types — see `ISSUE_ATTACHMENT_MIME_TYPES`. */
export const issueAttachmentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ISSUE_ATTACHMENT_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!(ISSUE_ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.mimetype)) {
      callback(new ApiError(415, 'This file type is not supported as an attachment'));
      return;
    }
    callback(null, true);
  },
});
