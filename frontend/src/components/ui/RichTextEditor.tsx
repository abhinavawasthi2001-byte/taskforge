'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import Highlight from '@tiptap/extension-highlight';
import { Button, Space, Divider, Modal, Input, Tooltip, Flex, Typography } from 'antd';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Link as LinkIcon,
  Table as TableIcon,
  Image as ImageIcon,
  Highlighter,
  Download,
  Upload,
} from 'lucide-react';
import { useState, useEffect } from 'react';

// Extend default TipTap Image extension to support customizable width attributes
const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '100%',
        renderHTML: (attributes) => ({
          width: attributes.width,
          style: `width: ${attributes.width}; max-width: 100%; height: auto; cursor: pointer; transition: all 0.2s;`,
        }),
        parseHTML: (element) => element.getAttribute('width') || element.style.width,
      },
    };
  },
});

// Custom Markdown Translators
function htmlToMarkdown(html: string): string {
  let md = html;
  md = md.replace(/<strong>(.*?)<\/strong>/gi, '**$1**');
  md = md.replace(/<b>(.*?)<\/b>/gi, '**$1**');
  md = md.replace(/<em>(.*?)<\/em>/gi, '*$1*');
  md = md.replace(/<i>(.*?)<\/i>/gi, '*$1*');
  md = md.replace(/<u>(.*?)<\/u>/gi, '<u>$1</u>');
  md = md.replace(/<s>(.*?)<\/s>/gi, '~~$1~~');
  md = md.replace(/<strike>(.*?)<\/strike>/gi, '~~$1~~');
  md = md.replace(/<h1>(.*?)<\/h1>/gi, '# $1\n\n');
  md = md.replace(/<h2>(.*?)<\/h2>/gi, '## $1\n\n');
  md = md.replace(/<h3>(.*?)<\/h3>/gi, '### $1\n\n');
  md = md.replace(/<blockquote>(.*?)<\/blockquote>/gi, '> $1\n\n');
  md = md.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/gi, '```\n$1\n```\n\n');
  md = md.replace(/<code>(.*?)<\/code>/gi, '`$1`');
  md = md.replace(/<a href="(.*?)">(.*?)<\/a>/gi, '[$2]($1)');
  md = md.replace(/<li>(.*?)<\/li>/gi, '- $1\n');
  md = md.replace(/<ul>([\s\S]*?)<\/ul>/gi, '$1\n');
  md = md.replace(/<ol>([\s\S]*?)<\/ol>/gi, '$1\n');
  md = md.replace(/<p>(.*?)<\/p>/gi, '$1\n\n');
  md = md.replace(/<br\s*\/?>/gi, '\n');
  return md.trim();
}

function markdownToHtml(markdown: string): string {
  let html = markdown;
  html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');
  html = html.replace(/^> (.*?)$/gm, '<blockquote>$1</blockquote>');
  html = html.replace(/^\- (.*?)$/gm, '<li>$1</li>');
  html = html.replace(/^\* (.*?)$/gm, '<li>$1</li>');
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/~~(.*?)~~/g, '<s>$1</s>');
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>');
  html = html.split('\n\n').map(p => {
    if (p.trim().startsWith('<h') || p.trim().startsWith('<block') || p.trim().startsWith('<li')) {
      return p;
    }
    return `<p>${p.replace(/\n/g, '<br />')}</p>`;
  }).join('');
  return html;
}

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
}

export function RichTextEditor({ value, onChange, placeholder = 'Write description…', editable = true }: RichTextEditorProps) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [markdownModalOpen, setMarkdownModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [markdownText, setMarkdownText] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      Link.configure({ openOnClick: false }),
      ResizableImage,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value,
    editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      handlePaste(view, event) {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of items) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              const reader = new FileReader();
              reader.onload = (readerEvent) => {
                const url = readerEvent.target?.result as string;
                if (url) {
                  const { schema } = view.state;
                  const node = schema.nodes.image.create({
                    src: url,
                    width: '50%', // default paste width
                  });
                  const transaction = view.state.tr.replaceSelectionWith(node);
                  view.dispatch(transaction);
                }
              };
              reader.readAsDataURL(file);
              return true; // Handled clipboard paste
            }
          }
        }
        return false;
      },
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  if (!editor) {
    return null;
  }

  const setLink = () => {
    if (linkUrl) {
      editor.chain().focus().setLink({ href: linkUrl }).run();
    } else {
      editor.chain().focus().unsetLink().run();
    }
    setLinkModalOpen(false);
    setLinkUrl('');
  };

  const addImage = () => {
    if (imageUrl) {
      editor.chain().focus().setImage({ src: imageUrl }).run();
    }
    setImageModalOpen(false);
    setImageUrl('');
  };

  const exportMarkdown = () => {
    const html = editor.getHTML();
    const md = htmlToMarkdown(html);
    setMarkdownText(md);
    setMarkdownModalOpen(true);
  };

  const importMarkdown = () => {
    const html = markdownToHtml(markdownText);
    editor.commands.setContent(html);
    onChange(html);
    setMarkdownModalOpen(false);
    setMarkdownText('');
  };

  const isImageSelected = editor.isActive('image');
  const resizeImage = (width: string) => {
    editor.chain().focus().updateAttributes('image', { width }).run();
  };

  return (
    <div
      style={{
        border: '1px solid var(--tf-border-color, #d9d9d9)',
        borderRadius: 6,
        background: 'var(--tf-bg-component, #fff)',
        overflow: 'hidden',
      }}
    >
      {editable && (
        <div
          style={{
            padding: 6,
            background: 'var(--tf-bg-header, #f5f5f5)',
            borderBottom: '1px solid var(--tf-border-color, #d9d9d9)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 4,
          }}
        >
          <Space size={2} wrap>
            <Tooltip title="Bold">
              <Button
                type={editor.isActive('bold') ? 'primary' : 'text'}
                size="small"
                icon={<Bold size={14} />}
                onClick={() => editor.chain().focus().toggleBold().run()}
              />
            </Tooltip>
            <Tooltip title="Italic">
              <Button
                type={editor.isActive('italic') ? 'primary' : 'text'}
                size="small"
                icon={<Italic size={14} />}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              />
            </Tooltip>
            <Tooltip title="Underline">
              <Button
                type={editor.isActive('underline') ? 'primary' : 'text'}
                size="small"
                icon={<UnderlineIcon size={14} />}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              />
            </Tooltip>
            <Tooltip title="Strikethrough">
              <Button
                type={editor.isActive('strike') ? 'primary' : 'text'}
                size="small"
                icon={<Strikethrough size={14} />}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              />
            </Tooltip>
            <Tooltip title="Highlight">
              <Button
                type={editor.isActive('highlight') ? 'primary' : 'text'}
                size="small"
                icon={<Highlighter size={14} />}
                onClick={() => editor.chain().focus().toggleHighlight().run()}
              />
            </Tooltip>
          </Space>

          <Divider type="vertical" style={{ height: 24, margin: '0 4px' }} />

          <Space size={2} wrap>
            <Tooltip title="Heading 1">
              <Button
                type={editor.isActive('heading', { level: 1 }) ? 'primary' : 'text'}
                size="small"
                icon={<Heading1 size={14} />}
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              />
            </Tooltip>
            <Tooltip title="Heading 2">
              <Button
                type={editor.isActive('heading', { level: 2 }) ? 'primary' : 'text'}
                size="small"
                icon={<Heading2 size={14} />}
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              />
            </Tooltip>
            <Tooltip title="Heading 3">
              <Button
                type={editor.isActive('heading', { level: 3 }) ? 'primary' : 'text'}
                size="small"
                icon={<Heading3 size={14} />}
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              />
            </Tooltip>
          </Space>

          <Divider type="vertical" style={{ height: 24, margin: '0 4px' }} />

          <Space size={2} wrap>
            <Tooltip title="Bullet List">
              <Button
                type={editor.isActive('bulletList') ? 'primary' : 'text'}
                size="small"
                icon={<List size={14} />}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              />
            </Tooltip>
            <Tooltip title="Ordered List">
              <Button
                type={editor.isActive('orderedList') ? 'primary' : 'text'}
                size="small"
                icon={<ListOrdered size={14} />}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              />
            </Tooltip>
            <Tooltip title="Block Quote">
              <Button
                type={editor.isActive('blockquote') ? 'primary' : 'text'}
                size="small"
                icon={<Quote size={14} />}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
              />
            </Tooltip>
            <Tooltip title="Code snippet">
              <Button
                type={editor.isActive('code') ? 'primary' : 'text'}
                size="small"
                icon={<Code size={14} />}
                onClick={() => editor.chain().focus().toggleCode().run()}
              />
            </Tooltip>
          </Space>

          <Divider type="vertical" style={{ height: 24, margin: '0 4px' }} />

          <Space size={2} wrap>
            <Tooltip title="Add Link">
              <Button
                type={editor.isActive('link') ? 'primary' : 'text'}
                size="small"
                icon={<LinkIcon size={14} />}
                onClick={() => {
                  setLinkUrl(editor.getAttributes('link').href || '');
                  setLinkModalOpen(true);
                }}
              />
            </Tooltip>
            <Tooltip title="Insert Image Link">
              <Button type="text" size="small" icon={<ImageIcon size={14} />} onClick={() => setImageModalOpen(true)} />
            </Tooltip>
            <Tooltip title="Insert Table">
              <Button
                type="text"
                size="small"
                icon={<TableIcon size={14} />}
                onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
              />
            </Tooltip>
          </Space>

          <Divider type="vertical" style={{ height: 24, margin: '0 4px' }} />

          <Space size={2} wrap style={{ marginLeft: 'auto' }}>
            <Tooltip title="Import Markdown">
              <Button
                type="text"
                size="small"
                icon={<Upload size={14} />}
                onClick={() => {
                  setMarkdownText('');
                  setMarkdownModalOpen(true);
                }}
              />
            </Tooltip>
            <Tooltip title="Export Markdown">
              <Button type="text" size="small" icon={<Download size={14} />} onClick={exportMarkdown} />
            </Tooltip>
          </Space>
        </div>
      )}

      {editable && isImageSelected && (
        <Flex
          align="center"
          gap={12}
          style={{
            padding: '6px 12px',
            background: 'var(--tf-bg-info-soft, #e6f7ff)',
            borderBottom: '1px solid var(--tf-border-color, #d9d9d9)',
          }}
        >
          <Typography.Text strong style={{ fontSize: 12 }}>
            Resize Selected Image:
          </Typography.Text>
          <Space size={6}>
            {['25%', '50%', '75%', '100%'].map((size) => (
              <Button
                key={size}
                size="small"
                type={editor.getAttributes('image').width === size ? 'primary' : 'default'}
                onClick={() => resizeImage(size)}
              >
                {size}
              </Button>
            ))}
          </Space>
        </Flex>
      )}

      <div style={{ padding: '8px 12px', minHeight: 120 }}>
        <EditorContent editor={editor} className="tf-tiptap-content" />
      </div>

      {/* Link Modal */}
      <Modal title="Hyperlink Editor" open={linkModalOpen} onOk={setLink} onCancel={() => setLinkModalOpen(false)}>
        <Input placeholder="Enter URL (https://...)" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
      </Modal>

      {/* Image Modal */}
      <Modal title="Embed Image Link" open={imageModalOpen} onOk={addImage} onCancel={() => setImageModalOpen(false)}>
        <Input placeholder="Image URL (https://...)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
      </Modal>

      {/* Markdown Import/Export Modal */}
      <Modal
        title="Markdown Translator"
        open={markdownModalOpen}
        onOk={importMarkdown}
        onCancel={() => setMarkdownModalOpen(false)}
        okText="Import to Editor"
        cancelText="Close"
      >
        <Input.TextArea
          rows={10}
          placeholder="Paste markdown content here..."
          value={markdownText}
          onChange={(e) => setMarkdownText(e.target.value)}
        />
      </Modal>
    </div>
  );
}
