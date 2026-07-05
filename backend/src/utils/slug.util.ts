import crypto from 'node:crypto';

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

export function slugWithRandomSuffix(baseSlug: string): string {
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${baseSlug.slice(0, 53)}-${suffix}`;
}
