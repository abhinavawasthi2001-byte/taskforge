import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

import { env } from '@/config/env.config';

export interface StoredFile {
  /** Public URL the client can render. */
  url: string;
  /** Driver-specific key used later to delete the asset. */
  storageKey: string;
}

interface StorageDriver {
  saveAvatar(buffer: Buffer, mimeType: string): Promise<StoredFile>;
  deleteAvatar(storageKey: string): Promise<void>;
  saveWorkspaceLogo(buffer: Buffer, mimeType: string): Promise<StoredFile>;
  deleteWorkspaceLogo(storageKey: string): Promise<void>;
  saveWorkspaceCover(buffer: Buffer, mimeType: string): Promise<StoredFile>;
  deleteWorkspaceCover(storageKey: string): Promise<void>;
  saveProjectIcon(buffer: Buffer, mimeType: string): Promise<StoredFile>;
  deleteProjectIcon(storageKey: string): Promise<void>;
  saveProjectCover(buffer: Buffer, mimeType: string): Promise<StoredFile>;
  deleteProjectCover(storageKey: string): Promise<void>;
  saveIssueAttachment(buffer: Buffer, originalFileName: string): Promise<StoredFile>;
  deleteIssueAttachment(storageKey: string): Promise<void>;
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Development driver: writes to `<uploadDir>/<folder>` which app.ts
 * serves statically under /uploads. `saveToFolder`/`deleteFromFolder` are
 * the shared implementation `saveAvatar`/`saveWorkspaceLogo`/
 * `saveWorkspaceCover` (and their delete counterparts) all delegate to —
 * `saveAvatar`'s folder ('avatars') and behavior are unchanged from
 * Phase 2, this just avoids copy-pasting the same read/write logic per
 * image kind.
 */
async function saveToFolder(folder: string, buffer: Buffer, mimeType: string): Promise<StoredFile> {
  const extension = EXTENSION_BY_MIME[mimeType] ?? 'jpg';
  const filename = `${crypto.randomUUID()}.${extension}`;
  const directory = path.resolve(env.uploadDir, folder);

  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, filename), buffer);

  return { url: `/uploads/${folder}/${filename}`, storageKey: filename };
}

async function deleteFromFolder(folder: string, storageKey: string): Promise<void> {
  const filePath = path.resolve(env.uploadDir, folder, path.basename(storageKey));
  await fs.rm(filePath, { force: true });
}

/**
 * Issue attachments (Phase 5) accept far more file types than the
 * image-only avatar/logo/icon uploads above (docs, zips, videos — see
 * `ISSUE_ATTACHMENT_MIME_TYPES`), so the extension is taken from the
 * ORIGINAL filename rather than a small mime→extension lookup table —
 * that table would need one entry per allowed mime type otherwise.
 */
async function saveIssueAttachmentToFolder(
  buffer: Buffer,
  originalFileName: string,
): Promise<StoredFile> {
  const extension = path.extname(originalFileName) || '';
  const filename = `${crypto.randomUUID()}${extension}`;
  const directory = path.resolve(env.uploadDir, 'issue-attachments');

  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, filename), buffer);

  return { url: `/uploads/issue-attachments/${filename}`, storageKey: filename };
}

const localDriver: StorageDriver = {
  saveAvatar: (buffer, mimeType) => saveToFolder('avatars', buffer, mimeType),
  deleteAvatar: (storageKey) => deleteFromFolder('avatars', storageKey),
  saveWorkspaceLogo: (buffer, mimeType) => saveToFolder('workspace-logos', buffer, mimeType),
  deleteWorkspaceLogo: (storageKey) => deleteFromFolder('workspace-logos', storageKey),
  saveWorkspaceCover: (buffer, mimeType) => saveToFolder('workspace-covers', buffer, mimeType),
  deleteWorkspaceCover: (storageKey) => deleteFromFolder('workspace-covers', storageKey),
  saveProjectIcon: (buffer, mimeType) => saveToFolder('project-icons', buffer, mimeType),
  deleteProjectIcon: (storageKey) => deleteFromFolder('project-icons', storageKey),
  saveProjectCover: (buffer, mimeType) => saveToFolder('project-covers', buffer, mimeType),
  deleteProjectCover: (storageKey) => deleteFromFolder('project-covers', storageKey),
  saveIssueAttachment: (buffer, originalFileName) =>
    saveIssueAttachmentToFolder(buffer, originalFileName),
  deleteIssueAttachment: (storageKey) => deleteFromFolder('issue-attachments', storageKey),
};

/**
 * Production driver placeholder. The interface is already what a
 * Cloudinary implementation needs (upload buffer → { secure_url,
 * public_id }; destroy by public_id) — install the `cloudinary` SDK,
 * implement these methods with the CLOUDINARY_* env vars, and set
 * STORAGE_DRIVER=cloudinary. No caller changes required.
 */
const notConfigured = (): Promise<never> =>
  Promise.reject(
    new Error(
      'Cloudinary driver not configured — install the cloudinary SDK and implement this driver.',
    ),
  );

const cloudinaryDriver: StorageDriver = {
  saveAvatar: notConfigured,
  deleteAvatar: notConfigured,
  saveWorkspaceLogo: notConfigured,
  deleteWorkspaceLogo: notConfigured,
  saveWorkspaceCover: notConfigured,
  deleteWorkspaceCover: notConfigured,
  saveProjectIcon: notConfigured,
  deleteProjectIcon: notConfigured,
  saveProjectCover: notConfigured,
  deleteProjectCover: notConfigured,
  saveIssueAttachment: notConfigured,
  deleteIssueAttachment: notConfigured,
};

export const storageService: StorageDriver =
  env.storageDriver === 'cloudinary' ? cloudinaryDriver : localDriver;
