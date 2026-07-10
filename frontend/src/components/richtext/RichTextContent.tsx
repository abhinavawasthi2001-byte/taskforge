'use client';

import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Link from '@tiptap/extension-link';
import Mention from '@tiptap/extension-mention';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import Underline from '@tiptap/extension-underline';
import { generateHTML } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import { useMemo } from 'react';

import { ResizableImage } from '@/components/richtext/ResizableImage';
import type { RichTextDoc } from '@/types/issue.types';

const lowlight = createLowlight(common);

/** Same extension set as `RichTextEditor` (minus interactive suggestion wiring) so read-only rendering matches what was authored exactly. */
const READ_ONLY_EXTENSIONS = [
  StarterKit.configure({ codeBlock: false, link: false, underline: false }),
  Underline,
  Link.configure({ openOnClick: true, autolink: true }),
  ResizableImage,
  Table,
  TableRow,
  TableHeader,
  TableCell,
  TaskList,
  TaskItem.configure({ nested: true }),
  CodeBlockLowlight.configure({ lowlight }),
  Mention.configure({ HTMLAttributes: { class: 'tf-mention' } }),
];

interface RichTextContentProps {
  doc: RichTextDoc | null;
  emptyText?: string;
}

/** Renders a stored TipTap document as static HTML — used for comment bodies, the issue description view, etc. */
export function RichTextContent({
  doc,
  emptyText = 'No description provided.',
}: RichTextContentProps) {
  const html = useMemo(() => {
    if (!doc || Object.keys(doc).length === 0) return null;
    try {
      return generateHTML(doc as never, READ_ONLY_EXTENSIONS);
    } catch {
      return null;
    }
  }, [doc]);

  if (!html) {
    return (
      <div
        className="tf-richtext-content tf-richtext-empty"
        style={{ color: 'var(--tf-color-text-tertiary)' }}
      >
        {emptyText}
      </div>
    );
  }

  // HTML is generated deterministically from a TipTap JSON doc, never raw user HTML.
  return <div className="tf-richtext-content" dangerouslySetInnerHTML={{ __html: html }} />;
}
