'use client';

import type { Editor } from '@tiptap/react';
import {
  Bold,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmojiPicker } from '@/components/richtext/EmojiPicker';
import { Tooltip } from '@/components/ui/Tooltip';

interface RichTextToolbarProps {
  editor: Editor;
  compact?: boolean;
}

interface ToolbarButtonProps {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
}

function ToolbarButton({ label, active, disabled, onClick, icon }: ToolbarButtonProps) {
  return (
    <Tooltip title={label}>
      <Button
        type={active ? 'primary' : 'text'}
        size="small"
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        onClick={onClick}
        icon={icon}
      />
    </Tooltip>
  );
}

/**
 * Full toolbar (Create/Edit Issue descriptions) vs `compact` (comment
 * composer) — compact drops headings/tables/images to keep the composer
 * from towering over the comment thread.
 */
export function RichTextToolbar({ editor, compact }: RichTextToolbarProps) {
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('');

  const applyLink = () => {
    if (linkValue.trim()) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkValue.trim() }).run();
    } else {
      editor.chain().focus().unsetLink().run();
    }
    setLinkPromptOpen(false);
    setLinkValue('');
  };

  const insertImage = () => {
    const url = window.prompt('Image URL');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 2,
        padding: '4px 6px',
        borderBottom: '1px solid var(--tf-color-border)',
        background: 'var(--tf-color-bg-subtle)',
      }}
    >
      <ToolbarButton
        label="Bold"
        icon={<Bold size={14} />}
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        label="Italic"
        icon={<Italic size={14} />}
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        label="Underline"
        icon={<UnderlineIcon size={14} />}
        active={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      />
      <ToolbarButton
        label="Strikethrough"
        icon={<Strikethrough size={14} />}
        active={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
      />
      <ToolbarButton
        label="Inline code"
        icon={<Code size={14} />}
        active={editor.isActive('code')}
        onClick={() => editor.chain().focus().toggleCode().run()}
      />

      {!compact && (
        <>
          <div className="tf-toolbar-divider" />
          <ToolbarButton
            label="Heading 1"
            icon={<Heading1 size={14} />}
            active={editor.isActive('heading', { level: 1 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          />
          <ToolbarButton
            label="Heading 2"
            icon={<Heading2 size={14} />}
            active={editor.isActive('heading', { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          />
          <ToolbarButton
            label="Heading 3"
            icon={<Heading3 size={14} />}
            active={editor.isActive('heading', { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          />
        </>
      )}

      <div className="tf-toolbar-divider" />
      <ToolbarButton
        label="Bullet list"
        icon={<List size={14} />}
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolbarButton
        label="Numbered list"
        icon={<ListOrdered size={14} />}
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
      <ToolbarButton
        label="Checklist"
        icon={<ListChecks size={14} />}
        active={editor.isActive('taskList')}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
      />
      <ToolbarButton
        label="Blockquote"
        icon={<Quote size={14} />}
        active={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
      />
      <ToolbarButton
        label="Code block"
        icon={<Code2 size={14} />}
        active={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
      />

      {!compact && (
        <>
          <div className="tf-toolbar-divider" />
          <ToolbarButton
            label="Table"
            icon={<TableIcon size={14} />}
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          />
          <ToolbarButton label="Image" icon={<ImageIcon size={14} />} onClick={insertImage} />
          <ToolbarButton
            label="Horizontal rule"
            icon={<Minus size={14} />}
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          />
        </>
      )}

      <div className="tf-toolbar-divider" />
      {linkPromptOpen ? (
        <input
          autoFocus
          value={linkValue}
          onChange={(event) => setLinkValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') applyLink();
            if (event.key === 'Escape') setLinkPromptOpen(false);
          }}
          onBlur={applyLink}
          placeholder="https://..."
          style={{
            fontSize: 12,
            border: '1px solid var(--tf-color-border)',
            borderRadius: 6,
            padding: '2px 6px',
            width: 160,
          }}
        />
      ) : (
        <ToolbarButton
          label="Link"
          icon={<LinkIcon size={14} />}
          active={editor.isActive('link')}
          onClick={() => {
            setLinkValue((editor.getAttributes('link').href as string | undefined) ?? '');
            setLinkPromptOpen(true);
          }}
        />
      )}

      <EmojiPicker onSelect={(emoji) => editor.chain().focus().insertContent(emoji).run()} />

      <div style={{ flex: 1 }} />
      <ToolbarButton
        label="Undo"
        icon={<Undo2 size={14} />}
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      />
      <ToolbarButton
        label="Redo"
        icon={<Redo2 size={14} />}
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      />
    </div>
  );
}
