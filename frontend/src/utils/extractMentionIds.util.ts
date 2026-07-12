import type { RichTextDoc } from '@/types/issue.types';

/**
 * Collects the user ids stored on a TipTap document's mention nodes
 * (`{ type: 'mention', attrs: { id } }` — written by the editor's mention
 * extension at selection time). This replaced Phase 5's plaintext
 * name-matching derivation, which could false-positive on a name merely
 * typed in prose and miss users sharing a display name. The backend
 * re-extracts from the same doc authoritatively (Phase 9's
 * `mentionExtractor.util.ts`); sending the ids from here keeps the
 * request shape backward-compatible.
 */
export function extractMentionIds(doc: RichTextDoc | null): string[] {
  const found = new Set<string>();

  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    if (record.type === 'mention') {
      const attrs = record.attrs as Record<string, unknown> | undefined;
      if (typeof attrs?.id === 'string') found.add(attrs.id);
    }
    if (Array.isArray(record.content)) {
      for (const child of record.content) walk(child);
    }
  };

  walk(doc);
  return [...found];
}
