'use client';

import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Link from '@tiptap/extension-link';
import Mention from '@tiptap/extension-mention';
import Placeholder from '@tiptap/extension-placeholder';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import Underline from '@tiptap/extension-underline';
import type { EditorView } from '@tiptap/pm/view';
import { EditorContent, useEditor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';
import { Download, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Markdown, type MarkdownStorage } from 'tiptap-markdown';

import { Button } from '@/components/ui/Button';
import { messageHelper } from '@/components/ui/messageHelper';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import { createMentionSuggestion } from '@/components/richtext/mentionSuggestion';
import { ResizableImage } from '@/components/richtext/ResizableImage';
import { RichTextToolbar } from '@/components/richtext/RichTextToolbar';
import type { RichTextDoc, UserSummary } from '@/types/issue.types';

const lowlight = createLowlight(common);

export interface RichTextEditorProps {
  value: RichTextDoc | null;
  onChange: (doc: RichTextDoc, plainText: string) => void;
  placeholder?: string;
  /** Comment composer vs full description editor — see `RichTextToolbar`. */
  compact?: boolean;
  /** Lets `@mention` resolve against the project's actual members instead of an empty list. */
  mentionCandidates?: UserSummary[];
  /** Ctrl/Cmd+Enter — used by the comment composer to submit without a mouse. */
  onSubmitShortcut?: () => void;
  /** Typing indicator hook-up (Phase 5 "Typing Indicator") — fired at most once per keystroke burst. */
  onTypingChange?: (isTyping: boolean) => void;
  minHeight?: number;
  autoFocus?: boolean;
  /**
   * Pasting (or dropping) an image calls this to get a hosted URL — wire
   * it to `issueApi.uploadAttachment` wherever an `issueId` already
   * exists (comments, editing an existing issue's description). Omit it
   * (e.g. the Create Issue page, before the issue exists yet) and pasted
   * images embed as a base64 data URL directly in the doc instead —
   * fine for the odd screenshot on a brand-new issue, not a general
   * storage strategy (a real upload keeps the document itself small).
   */
  onUploadImage?: (file: File) => Promise<string>;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Wraps TipTap with the full extension set the spec's "RICH TEXT EDITOR"
 * section asks for (bold/italic/underline/strike/headings/lists/tables/
 * images/links/mentions/emoji/checklist/code/code block/blockquote) plus
 * Markdown import/export via `tiptap-markdown`. Emoji has no dedicated
 * TipTap extension — it's just `insertContent(emoji)` from
 * `EmojiPicker`, since an emoji is plain unicode text once inserted.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder,
  compact,
  mentionCandidates = [],
  onSubmitShortcut,
  onTypingChange,
  minHeight = 120,
  autoFocus,
  onUploadImage,
}: RichTextEditorProps) {
  const [markdownModalOpen, setMarkdownModalOpen] = useState(false);
  const [markdownDraft, setMarkdownDraft] = useState('');
  const mentionCandidatesRef = useRef(mentionCandidates);
  mentionCandidatesRef.current = mentionCandidates;
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onUploadImageRef = useRef(onUploadImage);
  onUploadImageRef.current = onUploadImage;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ codeBlock: false, link: false, underline: false }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      ResizableImage,
      Placeholder.configure({ placeholder: placeholder ?? 'Write something…' }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      CodeBlockLowlight.configure({ lowlight }),
      Mention.configure({
        HTMLAttributes: { class: 'tf-mention' },
        suggestion: createMentionSuggestion(() => mentionCandidatesRef.current),
      }),
      // `html: true` — the "Import Markdown" dialog otherwise treats embedded tags (`<p>...</p>`,
      // common in content pasted from elsewhere) as literal text instead of parsing them.
      Markdown.configure({ html: true, transformCopiedText: false }),
    ],
    content: (value as JSONContent | null) ?? '',
    autofocus: autoFocus ?? false,
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getJSON() as RichTextDoc, currentEditor.getText());
      if (onTypingChange) {
        onTypingChange(true);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => onTypingChange(false), 2_000);
      }
    },
    editorProps: {
      attributes: { class: 'tf-richtext-content' },
      handleKeyDown: (_view, event) => {
        if (onSubmitShortcut && (event.metaKey || event.ctrlKey) && event.key === 'Enter') {
          onSubmitShortcut();
          return true;
        }
        return false;
      },
      // Clipboard paste — the spec's "paste image" ask. Drag-and-drop reuses the same insert
      // path, matching the spec's "Drag Drop" attachment feature, for free.
      handlePaste: (view, event) => {
        const file = Array.from(event.clipboardData?.items ?? [])
          .find((item) => item.type.startsWith('image/'))
          ?.getAsFile();
        if (!file) return false;
        event.preventDefault();
        void insertImageFile(view, file);
        return true;
      },
      handleDrop: (view, event) => {
        const file = Array.from(event.dataTransfer?.files ?? []).find((item) =>
          item.type.startsWith('image/'),
        );
        if (!file) return false;
        event.preventDefault();
        void insertImageFile(view, file);
        return true;
      },
    },
  });

  async function insertImageFile(view: EditorView, file: File): Promise<void> {
    try {
      const src = onUploadImageRef.current
        ? await onUploadImageRef.current(file)
        : await readFileAsDataUrl(file);
      const { schema } = view.state;
      view.dispatch(view.state.tr.replaceSelectionWith(schema.nodes.image.create({ src })));
    } catch {
      messageHelper.error('Could not insert image');
    }
  }

  // Reset editor content when a NEW document is loaded from outside (e.g. switching between issues) —
  // deliberately excludes `value` from deps otherwise so re-render loop from onUpdate->onChange->value doesn't fight the caret.
  const loadedIssueRef = useRef(value);
  useEffect(() => {
    if (editor && value !== loadedIssueRef.current) {
      editor.commands.setContent((value as JSONContent | null) ?? '');
      loadedIssueRef.current = value;
    }
  }, [editor, value]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  if (!editor) {
    return null;
  }

  const exportMarkdown = () => {
    // `editor.storage` is untyped for extensions added outside `useEditor`'s generic — `tiptap-markdown` exposes `MarkdownStorage` (`getMarkdown()`) at runtime under the `markdown` key.
    const storage = editor.storage as unknown as { markdown: MarkdownStorage };
    void navigator.clipboard.writeText(storage.markdown.getMarkdown());
    messageHelper.success('Markdown copied to clipboard');
  };

  const importMarkdown = () => {
    editor.commands.setContent(markdownDraft);
    onChange(editor.getJSON() as RichTextDoc, editor.getText());
    setMarkdownModalOpen(false);
    setMarkdownDraft('');
  };

  return (
    <div
      style={{
        border: '1px solid var(--tf-color-border)',
        borderRadius: 8,
        overflow: 'hidden',
        background: 'var(--tf-color-bg-surface)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <RichTextToolbar editor={editor} compact={compact} />
        </div>
        {!compact && (
          <div style={{ display: 'flex', gap: 2, paddingRight: 6 }}>
            <Button
              type="text"
              size="small"
              icon={<Upload size={14} />}
              onClick={() => setMarkdownModalOpen(true)}
              title="Import Markdown"
            />
            <Button
              type="text"
              size="small"
              icon={<Download size={14} />}
              onClick={exportMarkdown}
              title="Export Markdown"
            />
          </div>
        )}
      </div>
      <div
        style={{ minHeight, padding: '10px 12px', cursor: 'text' }}
        onClick={() => editor.commands.focus()}
      >
        <EditorContent editor={editor} />
      </div>

      <Modal
        title="Import Markdown"
        open={markdownModalOpen}
        onOk={importMarkdown}
        onCancel={() => setMarkdownModalOpen(false)}
        okText="Import"
      >
        <TextArea
          rows={10}
          value={markdownDraft}
          onChange={(event) => setMarkdownDraft(event.target.value)}
          placeholder="Paste Markdown here…"
        />
      </Modal>
    </div>
  );
}
