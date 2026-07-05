import multer from 'multer';

import { env } from '@/config/env.config';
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
