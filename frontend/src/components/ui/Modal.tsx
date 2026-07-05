'use client';

import { Modal as AntModal, type ModalProps } from 'antd';

export type { ModalProps };

export function Modal(props: ModalProps) {
  return <AntModal {...props} />;
}

/** Imperative confirmation dialog (delete/leave-page style prompts). */
export const confirmModal = AntModal.confirm;
