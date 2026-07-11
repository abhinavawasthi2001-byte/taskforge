'use client';

import { Upload as AntUpload } from 'antd';
import { UploadCloud } from 'lucide-react';
import { useRef, type ChangeEvent, type ReactNode } from 'react';

import { Button } from '@/components/ui/Button';
import { messageHelper } from '@/components/ui/messageHelper';

export interface FileUploadProps {
  variant?: 'dragger' | 'button';
  /** Omit to accept any file type — matches antd's own default. */
  accept?: string;
  /** Omit (with `maxSizeLabel`) to skip client-side size validation entirely. */
  maxSizeBytes?: number;
  maxSizeLabel?: string;
  onFile: (file: File) => void;
  disabled?: boolean;
  uploading?: boolean;
  buttonLabel?: ReactNode;
  buttonIcon?: ReactNode;
  hint?: ReactNode;
  ariaLabel?: string;
  /** `dragger` variant only — antd calls `beforeUpload` once per file either way. */
  multiple?: boolean;
}

/**
 * One shared driver for every "pick a file, enforce a size/type limit, hand
 * it off" surface in the app — a drag-and-drop zone (`AttachmentPanel`) or a
 * plain trigger button + hidden input (the avatar/cover crop uploaders,
 * which then open their own crop modal; `RichTextEditor`'s toolbar image
 * button). Cropping, preview, and the actual upload API call stay with each
 * caller — this only owns "get me a validated File," which is the part that
 * was previously duplicated byte-for-byte across every upload surface.
 */
export function FileUpload({
  variant = 'button',
  accept,
  maxSizeBytes,
  maxSizeLabel,
  onFile,
  disabled,
  uploading,
  buttonLabel = 'Upload',
  buttonIcon = <UploadCloud size={14} />,
  hint,
  ariaLabel = 'Choose file',
  multiple,
}: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndEmit = (file: File): boolean => {
    if (maxSizeBytes !== undefined && file.size > maxSizeBytes) {
      messageHelper.error(`File must be smaller than ${maxSizeLabel}`);
      return false;
    }
    onFile(file);
    return false;
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      validateAndEmit(file);
    }
  };

  if (variant === 'dragger') {
    return (
      <AntUpload.Dragger
        accept={accept}
        multiple={multiple}
        disabled={disabled || uploading}
        showUploadList={false}
        beforeUpload={validateAndEmit}
      >
        <UploadCloud size={28} style={{ color: 'var(--tf-color-text-tertiary)' }} />
        <p style={{ marginTop: 8, marginBottom: 0, fontSize: 13 }}>
          {hint ?? 'Drag & drop files here, or click to browse'}
        </p>
      </AntUpload.Dragger>
    );
  }

  return (
    <>
      <Button
        icon={buttonIcon}
        disabled={disabled}
        loading={uploading}
        onClick={() => fileInputRef.current?.click()}
      >
        {buttonLabel}
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        onChange={handleInputChange}
        aria-label={ariaLabel}
      />
    </>
  );
}
