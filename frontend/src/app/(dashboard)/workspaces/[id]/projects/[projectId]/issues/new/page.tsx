'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Flex } from 'antd';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { MultiSelect } from '@/components/ui/MultiSelect';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { RichTextEditor } from '@/components/richtext/RichTextEditor';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { ROUTES } from '@/constants/routes.constants';
import { issueApi } from '@/services/issue.service';
import type { RichTextDoc } from '@/types/issue.types';
import { ISSUE_TYPES } from '@/types/project.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { createIssueSchema, type CreateIssueFormValues } from '@/validators/issue.schemas';

const ISSUE_TYPE_OPTIONS = ISSUE_TYPES.map((value) => ({
  value,
  label: value.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
}));

export default function CreateIssuePage() {
  const { id: workspaceId, projectId } = useParams<{ id: string; projectId: string }>();
  const router = useRouter();
  const { statuses, priorities, labels } = useProjectTaxonomy(projectId);
  const { data: membersPage } = useProjectMembers(projectId, { limit: 100 });
  const members = membersPage?.items ?? [];

  const [description, setDescription] = useState<RichTextDoc | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateIssueFormValues>({
    resolver: zodResolver(createIssueSchema),
    defaultValues: { projectId, title: '', type: 'task' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const issue = await issueApi.create({ ...values, description: description ?? undefined });
      messageHelper.success(`${issue.key} created`);
      router.push(ROUTES.issueDetail(workspaceId, projectId, issue.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  return (
    <div>
      <PageHeader title="Create issue" onBack={() => router.back()} />

      <DashboardCard>
        <form onSubmit={onSubmit} noValidate>
          <Flex vertical gap={16}>
            <Flex gap={16}>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="type"
                  render={({ field }) => (
                    <FormItem label="Type" error={errors.type?.message} required>
                      <Select {...field} options={ISSUE_TYPE_OPTIONS} />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="statusId"
                  render={({ field }) => (
                    <FormItem label="Status (optional)">
                      <Select
                        {...field}
                        allowClear
                        placeholder="Default status"
                        options={statuses.map((status) => ({
                          value: status.id,
                          label: status.name,
                        }))}
                      />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="priorityId"
                  render={({ field }) => (
                    <FormItem label="Priority (optional)">
                      <Select
                        {...field}
                        allowClear
                        placeholder="None"
                        options={priorities.map((priority) => ({
                          value: priority.id,
                          label: priority.name,
                        }))}
                      />
                    </FormItem>
                  )}
                />
              </div>
            </Flex>

            <Controller
              control={control}
              name="title"
              render={({ field }) => (
                <FormItem label="Title" error={errors.title?.message} required>
                  <Input {...field} placeholder="Short, descriptive summary" autoFocus />
                </FormItem>
              )}
            />

            <FormItem label="Description">
              <RichTextEditor
                value={description}
                onChange={(doc, text) => {
                  setDescription(doc);
                  void text;
                }}
                mentionCandidates={members.map((member) => member.user)}
                placeholder="Describe the issue in detail…"
                minHeight={160}
              />
            </FormItem>

            <Flex gap={16}>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="assigneeId"
                  render={({ field }) => (
                    <FormItem label="Assignee (optional)">
                      <Select
                        {...field}
                        allowClear
                        showSearch
                        optionFilterProp="label"
                        placeholder="Unassigned"
                        options={members.map((member) => ({
                          value: member.user.id,
                          label: `${member.user.firstName} ${member.user.lastName}`,
                        }))}
                      />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="labelIds"
                  render={({ field }) => (
                    <FormItem label="Labels (optional)">
                      <MultiSelect
                        {...field}
                        options={labels.map((label) => ({ value: label.id, label: label.name }))}
                      />
                    </FormItem>
                  )}
                />
              </div>
            </Flex>

            <Flex gap={16}>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="storyPoints"
                  render={({ field }) => (
                    <FormItem label="Story Points (optional)">
                      <Input
                        name={field.name}
                        value={field.value ?? ''}
                        onBlur={field.onBlur}
                        onChange={(event) =>
                          field.onChange(
                            event.target.value ? Number(event.target.value) : undefined,
                          )
                        }
                        type="number"
                        min={0}
                      />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem label="Start Date (optional)">
                      <Input {...field} type="date" />
                    </FormItem>
                  )}
                />
              </div>
              <div style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem label="Due Date (optional)">
                      <Input {...field} type="date" />
                    </FormItem>
                  )}
                />
              </div>
            </Flex>

            <Button
              type="primary"
              htmlType="submit"
              loading={isSubmitting}
              style={{ width: 'fit-content' }}
            >
              Create issue
            </Button>
          </Flex>
        </form>
      </DashboardCard>
    </div>
  );
}
