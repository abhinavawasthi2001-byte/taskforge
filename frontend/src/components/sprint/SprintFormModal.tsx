'use client';

import { Flex } from 'antd';
import { useEffect, useState } from 'react';

import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import type { Sprint } from '@/types/sprint.types';

interface SprintFormValues {
  name: string;
  goal: string;
  description: string;
  startDate: string;
  endDate: string;
  storyPointCapacity: number | null;
}

interface SprintFormModalProps {
  open: boolean;
  sprint?: Sprint | null;
  loading?: boolean;
  onSubmit: (values: SprintFormValues) => Promise<void>;
  onCancel: () => void;
}

const DEFAULT_VALUES: SprintFormValues = {
  name: '',
  goal: '',
  description: '',
  startDate: '',
  endDate: '',
  storyPointCapacity: null,
};

/** Shared by "Create Sprint" and the sprint's own general-info edit. */
export function SprintFormModal({ open, sprint, loading, onSubmit, onCancel }: SprintFormModalProps) {
  const [values, setValues] = useState<SprintFormValues>(DEFAULT_VALUES);

  useEffect(() => {
    if (!open) return;
    setValues(
      sprint
        ? {
            name: sprint.name,
            goal: sprint.goal,
            description: sprint.description,
            startDate: sprint.startDate ? sprint.startDate.slice(0, 10) : '',
            endDate: sprint.endDate ? sprint.endDate.slice(0, 10) : '',
            storyPointCapacity: sprint.storyPointCapacity,
          }
        : DEFAULT_VALUES,
    );
  }, [open, sprint]);

  return (
    <Modal
      title={sprint ? 'Edit sprint' : 'Create sprint'}
      open={open}
      onCancel={onCancel}
      onOk={() => onSubmit(values)}
      okText={sprint ? 'Save' : 'Create'}
      confirmLoading={loading}
      okButtonProps={{ disabled: !values.name.trim() }}
      destroyOnHidden
    >
      <Flex vertical gap={4}>
        <FormItem label="Name" required>
          <Input
            value={values.name}
            onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))}
            placeholder="e.g. Sprint 12"
            autoFocus
          />
        </FormItem>
        <FormItem label="Goal">
          <Input
            value={values.goal}
            onChange={(event) => setValues((v) => ({ ...v, goal: event.target.value }))}
            placeholder="What is this sprint trying to achieve?"
          />
        </FormItem>
        <FormItem label="Description">
          <TextArea
            rows={2}
            value={values.description}
            onChange={(event) => setValues((v) => ({ ...v, description: event.target.value }))}
          />
        </FormItem>
        <Flex gap={12}>
          <div style={{ flex: 1 }}>
            <FormItem label="Start date">
              <Input
                type="date"
                value={values.startDate}
                onChange={(event) => setValues((v) => ({ ...v, startDate: event.target.value }))}
              />
            </FormItem>
          </div>
          <div style={{ flex: 1 }}>
            <FormItem label="End date">
              <Input
                type="date"
                value={values.endDate}
                onChange={(event) => setValues((v) => ({ ...v, endDate: event.target.value }))}
              />
            </FormItem>
          </div>
        </Flex>
        <FormItem label="Story point capacity">
          <Input
            type="number"
            min={0}
            value={values.storyPointCapacity ?? ''}
            onChange={(event) =>
              setValues((v) => ({
                ...v,
                storyPointCapacity: event.target.value === '' ? null : Number(event.target.value),
              }))
            }
            placeholder="No limit"
          />
        </FormItem>
      </Flex>
    </Modal>
  );
}
