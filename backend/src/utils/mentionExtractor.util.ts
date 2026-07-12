import { Types } from 'mongoose';

/**
 * Walks a TipTap/ProseMirror JSON document and collects the user ids
 * stored on its mention nodes (`{ type: 'mention', attrs: { id, label } }`
 * — the shape the frontend's @tiptap/extension-mention writes, with
 * `attrs.id` set to the real user id at selection time).
 *
 * This is the authoritative mention source for Phase 9: the doc's own
 * nodes can't false-positive the way deriving mentions from plaintext
 * name-matching could (two users sharing a name, or a name merely typed
 * in prose without an @mention). The client-supplied `mentionedUserIds`
 * array is still accepted for backward compatibility and unioned in by
 * callers, but anything that isn't a valid ObjectId is dropped here.
 */
export function extractMentionedUserIds(doc: unknown): string[] {
  const found = new Set<string>();

  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;

    if (record.type === 'mention') {
      const attrs = record.attrs as Record<string, unknown> | undefined;
      const id = attrs?.id;
      if (typeof id === 'string' && Types.ObjectId.isValid(id)) {
        found.add(id);
      }
    }

    const content = record.content;
    if (Array.isArray(content)) {
      for (const child of content) walk(child);
    }
  };

  walk(doc);
  return [...found];
}

/** Union of doc-extracted and client-supplied mention ids, deduplicated, invalid ids dropped. */
export function resolveMentionedUserIds(doc: unknown, clientProvided?: string[]): string[] {
  const merged = new Set(extractMentionedUserIds(doc));
  for (const id of clientProvided ?? []) {
    if (Types.ObjectId.isValid(id)) merged.add(id);
  }
  return [...merged];
}
