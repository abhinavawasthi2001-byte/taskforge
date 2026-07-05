import dotenv from 'dotenv';

dotenv.config();

function getRequiredEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Centralized, validated access to process.env.
 * Every other module reads configuration from here instead of
 * touching `process.env` directly, so misconfiguration fails fast at boot.
 */
export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  mongoUri: getRequiredEnv('MONGODB_URI'),
  clientOrigin: getRequiredEnv('CLIENT_ORIGIN'),

  // JWT — separate secrets so a leaked access secret can't mint refresh tokens.
  jwtAccessSecret: getRequiredEnv('JWT_ACCESS_SECRET'),
  jwtRefreshSecret: getRequiredEnv('JWT_REFRESH_SECRET'),
  jwtAccessTtlSeconds: Number(process.env.JWT_ACCESS_TTL_SECONDS ?? 15 * 60),
  jwtRefreshTtlSeconds: Number(process.env.JWT_REFRESH_TTL_SECONDS ?? 7 * 24 * 60 * 60),

  // Account security
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
  maxFailedLoginAttempts: Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS ?? 5),
  accountLockMinutes: Number(process.env.ACCOUNT_LOCK_MINUTES ?? 15),

  // Token lifetimes
  emailVerificationTtlHours: Number(process.env.EMAIL_VERIFICATION_TTL_HOURS ?? 24),
  passwordResetTtlMinutes: Number(process.env.PASSWORD_RESET_TTL_MINUTES ?? 60),

  // Email — when SMTP_HOST is unset (local dev), emails are logged instead of sent.
  smtpHost: process.env.SMTP_HOST ?? '',
  smtpPort: Number(process.env.SMTP_PORT ?? 587),
  smtpUser: process.env.SMTP_USER ?? '',
  smtpPassword: process.env.SMTP_PASSWORD ?? '',
  emailFrom: process.env.EMAIL_FROM ?? 'TaskForge <no-reply@taskforge.local>',

  // Avatar storage — 'local' writes to uploadDir; 'cloudinary' is the
  // production driver (wire credentials before enabling).
  storageDriver: (process.env.STORAGE_DRIVER ?? 'local') as 'local' | 'cloudinary',
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  maxAvatarSizeBytes: Number(process.env.MAX_AVATAR_SIZE_BYTES ?? 2 * 1024 * 1024),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
} as const;

export const isProduction = env.nodeEnv === 'production';
