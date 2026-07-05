'use client';

import { Flex, Typography } from 'antd';
import { useState } from 'react';

import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

interface ConfirmationModalProps {
  open: boolean;
  title: string;
  description: string;
  /** The exact text the user must type to enable the confirm button (e.g. the workspace's slug). */
  confirmText: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Type-to-confirm dialog for irreversible actions (delete workspace, remove
 * the owner, etc.) — the confirm button stays disabled until the user
 * retypes `confirmText` exactly, matching the safeguard GitHub/Linear use
 * for the same class of action.
 */
export function ConfirmationModal({
  open,
  title,
  description,
  confirmText,
  confirmLabel = 'Confirm',
  loading,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  const [typed, setTyped] = useState('');

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onCancel}
      afterClose={() => setTyped('')}
      onOk={onConfirm}
      okText={confirmLabel}
      okButtonProps={{ danger: true, disabled: typed !== confirmText, loading }}
      destroyOnHidden
    >
      <Flex vertical gap={12}>
        <Typography.Text>{description}</Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          Type <Typography.Text strong>{confirmText}</Typography.Text> to confirm.
        </Typography.Text>
        <Input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          placeholder={confirmText}
          autoFocus
        />
      </Flex>
    </Modal>
  );
}
