'use client';

import { Flex } from 'antd';
import { useEffect, useState } from 'react';

import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { QueryBuilder } from '@/components/search/QueryBuilder';
import { SAVED_SEARCH_VISIBILITIES, type SavedSearch, type SavedSearchVisibility } from '@/types/search.types';

interface SavedSearchFormValues {
  name: string;
  queryString: string;
  visibility: SavedSearchVisibility;
}

interface SavedSearchFormModalProps {
  open: boolean;
  savedSearch?: SavedSearch | null;
  initialQueryString?: string;
  loading?: boolean;
  onSubmit: (values: SavedSearchFormValues) => Promise<void>;
  onCancel: () => void;
}

const VISIBILITY_LABEL: Record<SavedSearchVisibility, string> = {
  private: 'Only me',
  workspace: 'Everyone in this workspace',
};

/** Create/edit a Saved Search — also how the spec's "Save Query" (Query Builder) and "Save View" actions both work, since a saved query and a named view are the same object here. */
export function SavedSearchFormModal({
  open,
  savedSearch,
  initialQueryString,
  loading,
  onSubmit,
  onCancel,
}: SavedSearchFormModalProps) {
  const [values, setValues] = useState<SavedSearchFormValues>({
    name: '',
    queryString: '',
    visibility: 'private',
  });

  useEffect(() => {
    if (!open) return;
    setValues(
      savedSearch
        ? { name: savedSearch.name, queryString: savedSearch.queryString, visibility: savedSearch.visibility }
        : { name: '', queryString: initialQueryString ?? '', visibility: 'private' },
    );
  }, [open, savedSearch, initialQueryString]);

  return (
    <Modal
      title={savedSearch ? 'Edit saved search' : 'Save this search'}
      open={open}
      onCancel={onCancel}
      onOk={() => onSubmit(values)}
      okText={savedSearch ? 'Save' : 'Create'}
      confirmLoading={loading}
      okButtonProps={{ disabled: !values.name.trim() }}
      width={560}
      destroyOnHidden
    >
      <Flex vertical gap={4}>
        <FormItem label="Name" required>
          <Input
            value={values.name}
            onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))}
            placeholder="e.g. My High-Priority Bugs"
            autoFocus
          />
        </FormItem>
        <FormItem label="Query">
          <QueryBuilder
            value={values.queryString}
            onChange={(queryString) => setValues((v) => ({ ...v, queryString }))}
          />
        </FormItem>
        <FormItem label="Visibility">
          <Select<SavedSearchVisibility>
            value={values.visibility}
            onChange={(visibility) => setValues((v) => ({ ...v, visibility }))}
            options={SAVED_SEARCH_VISIBILITIES.map((v) => ({ value: v, label: VISIBILITY_LABEL[v] }))}
          />
        </FormItem>
      </Flex>
    </Modal>
  );
}
