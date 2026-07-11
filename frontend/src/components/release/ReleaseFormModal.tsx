'use client';

import { Flex } from 'antd';
import { useEffect, useState } from 'react';

import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import type { Release } from '@/types/release.types';

interface ReleaseFormValues {
  name: string;
  version: string;
  description: string;
  targetDate: string;
}

interface ReleaseFormModalProps {
  open: boolean;
  release?: Release | null;
  loading?: boolean;
  onSubmit: (values: ReleaseFormValues) => Promise<void>;
  onCancel: () => void;
}

const DEFAULT_VALUES: ReleaseFormValues = { name: '', version: '', description: '', targetDate: '' };

/** Shared by "Create Release" and Release Details' general-info edit. */
export function ReleaseFormModal({ open, release, loading, onSubmit, onCancel }: ReleaseFormModalProps) {
  const [values, setValues] = useState<ReleaseFormValues>(DEFAULT_VALUES);

  useEffect(() => {
    if (!open) return;
    setValues(
      release
        ? {
            name: release.name,
            version: release.version,
            description: release.description,
            targetDate: release.targetDate ? release.targetDate.slice(0, 10) : '',
          }
        : DEFAULT_VALUES,
    );
  }, [open, release]);

  return (
    <Modal
      title={release ? 'Edit release' : 'Create release'}
      open={open}
      onCancel={onCancel}
      onOk={() => onSubmit(values)}
      okText={release ? 'Save' : 'Create'}
      confirmLoading={loading}
      okButtonProps={{ disabled: !values.name.trim() || !values.version.trim() }}
      destroyOnHidden
    >
      <Flex vertical gap={4}>
        <Flex gap={12}>
          <div style={{ flex: 2 }}>
            <FormItem label="Name" required>
              <Input
                value={values.name}
                onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))}
                placeholder="e.g. Autumn Release"
                autoFocus
              />
            </FormItem>
          </div>
          <div style={{ flex: 1 }}>
            <FormItem label="Version" required>
              <Input
                value={values.version}
                onChange={(event) => setValues((v) => ({ ...v, version: event.target.value }))}
                placeholder="v1.2.0"
              />
            </FormItem>
          </div>
        </Flex>
        <FormItem label="Description">
          <TextArea
            rows={2}
            value={values.description}
            onChange={(event) => setValues((v) => ({ ...v, description: event.target.value }))}
          />
        </FormItem>
        <FormItem label="Target date">
          <Input
            type="date"
            value={values.targetDate}
            onChange={(event) => setValues((v) => ({ ...v, targetDate: event.target.value }))}
          />
        </FormItem>
      </Flex>
    </Modal>
  );
}
