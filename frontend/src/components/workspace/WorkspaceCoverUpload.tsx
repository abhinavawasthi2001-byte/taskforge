'use client';

import { Flex, Typography } from 'antd';
import { ImageOff, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

import { Button } from '@/components/ui/Button';
import { messageHelper } from '@/components/ui/messageHelper';
import { Modal } from '@/components/ui/Modal';
import { workspaceApi } from '@/services/workspace.service';
import type { Workspace } from '@/types/workspace.types';
import { cropImageToBlob } from '@/utils/cropImage.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { resolveAvatarUrl } from '@/utils/resolveAvatarUrl.util';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const COVER_ASPECT = 4;
const COVER_OUTPUT = { width: 1200, height: 300 };

interface WorkspaceCoverUploadProps {
  workspace: Workspace;
  onUpdated: (workspace: Workspace) => void;
}

/** Banner-shaped counterpart to `WorkspaceLogoUpload` — wide (4:1) crop instead of square. */
export function WorkspaceCoverUpload({ workspace, onUpdated }: WorkspaceCoverUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      messageHelper.error('Image must be smaller than 5 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setImageSrc(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleCropSave = async () => {
    if (!imageSrc || !croppedArea) {
      return;
    }

    setIsSaving(true);
    try {
      const blob = await cropImageToBlob(imageSrc, croppedArea, COVER_OUTPUT);
      const updated = await workspaceApi.uploadCover(workspace.id, blob);
      onUpdated(updated);
      setImageSrc(null);
      messageHelper.success('Cover image updated');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const updated = await workspaceApi.deleteCover(workspace.id);
      onUpdated(updated);
      messageHelper.success('Cover image removed');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  const coverUrl = resolveAvatarUrl(workspace.coverImageUrl);

  return (
    <Flex vertical gap={12}>
      <div
        style={{
          height: 140,
          borderRadius: 'var(--tf-radius-card)',
          border: '1px solid var(--tf-color-border)',
          background: coverUrl
            ? `url(${coverUrl}) center/cover no-repeat`
            : 'var(--tf-color-bg-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {!coverUrl && <ImageOff size={24} style={{ color: 'var(--tf-color-text-tertiary)' }} />}
      </div>

      <Flex gap={8}>
        <Button icon={<Upload size={14} />} onClick={() => fileInputRef.current?.click()}>
          Upload cover
        </Button>
        {workspace.coverImageUrl && (
          <Button loading={isDeleting} onClick={handleDelete}>
            Remove
          </Button>
        )}
      </Flex>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        JPEG, PNG or WebP. Max 5 MB. Recommended 1200×300.
      </Typography.Text>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        aria-label="Choose workspace cover image"
      />

      <Modal
        title="Crop cover image"
        open={imageSrc !== null}
        onCancel={() => setImageSrc(null)}
        onOk={handleCropSave}
        okText="Save cover"
        confirmLoading={isSaving}
        destroyOnHidden
        width={640}
      >
        <div style={{ position: 'relative', width: '100%', height: 240 }}>
          {imageSrc && (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={COVER_ASPECT}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_area, areaPixels) => setCroppedArea(areaPixels)}
            />
          )}
        </div>
      </Modal>
    </Flex>
  );
}
