'use client';

import { Flex, Slider, Typography } from 'antd';
import { Trash2, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

import { Button } from '@/components/ui/Button';
import { messageHelper } from '@/components/ui/messageHelper';
import { Modal } from '@/components/ui/Modal';
import { WorkspaceAvatar } from '@/components/workspace/WorkspaceAvatar';
import { workspaceApi } from '@/services/workspace.service';
import type { Workspace } from '@/types/workspace.types';
import { cropImageToBlob } from '@/utils/cropImage.util';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const MAX_FILE_BYTES = 2 * 1024 * 1024;

interface WorkspaceLogoUploadProps {
  workspace: Workspace;
  onUpdated: (workspace: Workspace) => void;
}

/** Same pick → crop (1:1) → upload flow as `AvatarUploader`, targeting the workspace logo endpoints instead of the user's own avatar. */
export function WorkspaceLogoUpload({ workspace, onUpdated }: WorkspaceLogoUploadProps) {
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
      messageHelper.error('Image must be smaller than 2 MB');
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
      const blob = await cropImageToBlob(imageSrc, croppedArea);
      const updated = await workspaceApi.uploadLogo(workspace.id, blob);
      onUpdated(updated);
      setImageSrc(null);
      messageHelper.success('Logo updated');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const updated = await workspaceApi.deleteLogo(workspace.id);
      onUpdated(updated);
      messageHelper.success('Logo removed');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Flex align="center" gap={16}>
      <WorkspaceAvatar workspace={workspace} size={72} />

      <Flex vertical gap={8}>
        <Flex gap={8}>
          <Button icon={<Upload size={14} />} onClick={() => fileInputRef.current?.click()}>
            Upload
          </Button>
          {workspace.logoUrl && (
            <Button danger icon={<Trash2 size={14} />} loading={isDeleting} onClick={handleDelete}>
              Remove
            </Button>
          )}
        </Flex>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          JPEG, PNG or WebP. Max 2 MB.
        </Typography.Text>
      </Flex>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        aria-label="Choose workspace logo"
      />

      <Modal
        title="Crop workspace logo"
        open={imageSrc !== null}
        onCancel={() => setImageSrc(null)}
        onOk={handleCropSave}
        okText="Save logo"
        confirmLoading={isSaving}
        destroyOnHidden
      >
        <Flex vertical gap={16}>
          <div style={{ position: 'relative', width: '100%', height: 300 }}>
            {imageSrc && (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_area, areaPixels) => setCroppedArea(areaPixels)}
              />
            )}
          </div>
          <Flex align="center" gap={12}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              Zoom
            </Typography.Text>
            <Slider
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={setZoom}
              style={{ flex: 1 }}
            />
          </Flex>
        </Flex>
      </Modal>
    </Flex>
  );
}
