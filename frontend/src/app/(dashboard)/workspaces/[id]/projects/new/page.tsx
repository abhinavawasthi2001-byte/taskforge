'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Col, Flex, Row } from 'antd';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { FormItem } from '@/components/ui/FormItem';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { ProjectTemplateCard } from '@/components/project/ProjectTemplateCard';
import { ROUTES } from '@/constants/routes.constants';
import { useProjectContext } from '@/contexts/ProjectContext';
import { useProjectTemplates } from '@/hooks/useProjectTemplates';
import { projectApi } from '@/services/project.service';
import { ISSUE_TYPES, PROJECT_VISIBILITIES } from '@/types/project.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';
import { createProjectSchema, type CreateProjectFormValues } from '@/validators/project.schemas';

const VISIBILITY_OPTIONS = PROJECT_VISIBILITIES.map((value) => ({
  value,
  label:
    value === 'public'
      ? 'Public — anyone signed in can find it'
      : value === 'internal'
        ? 'Internal — any workspace member can view'
        : 'Private — invite only',
}));

const ISSUE_TYPE_OPTIONS = ISSUE_TYPES.map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

export default function CreateProjectPage() {
  const { id: workspaceId } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { switchProject } = useProjectContext();
  const { data: templates } = useProjectTemplates();

  const [templateKey, setTemplateKey] = useState('blank');

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      workspaceId,
      name: '',
      key: '',
      slug: '',
      description: '',
      visibility: 'private',
      defaultIssueType: 'task',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const project = await projectApi.create({
        ...values,
        key: values.key || undefined,
        slug: values.slug || undefined,
        templateKey,
      });
      switchProject(project.id);
      queryClient.invalidateQueries({ queryKey: ['projects', 'selector', workspaceId] });
      messageHelper.success('Project created');
      router.push(ROUTES.projectDashboard(workspaceId, project.id));
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  });

  return (
    <div>
      <PageHeader
        title="Create project"
        subtitle="Set up a new project for issues, boards, and sprints"
        onBack={() => router.back()}
      />

      <Flex vertical gap={24}>
        <DashboardCard title="Choose a template">
          <Row gutter={[12, 12]}>
            {(templates ?? []).map((template) => (
              <Col key={template.key} xs={24} sm={12} md={8}>
                <ProjectTemplateCard
                  template={template}
                  selected={templateKey === template.key}
                  onSelect={() => setTemplateKey(template.key)}
                />
              </Col>
            ))}
          </Row>
        </DashboardCard>

        <DashboardCard>
          <form onSubmit={onSubmit} noValidate>
            <Flex vertical gap={16}>
              <Flex gap={16}>
                <div style={{ flex: 2 }}>
                  <Controller
                    control={control}
                    name="name"
                    render={({ field }) => (
                      <FormItem label="Project name" error={errors.name?.message} required>
                        <Input {...field} placeholder="Website Redesign" autoFocus />
                      </FormItem>
                    )}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name="key"
                    render={({ field }) => (
                      <FormItem label="Key (optional)" error={errors.key?.message}>
                        <Input {...field} placeholder="WEB" />
                      </FormItem>
                    )}
                  />
                </div>
              </Flex>

              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <FormItem label="Description" error={errors.description?.message}>
                    <TextArea {...field} rows={3} placeholder="What's this project for?" />
                  </FormItem>
                )}
              />

              <Flex gap={16}>
                <div style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name="visibility"
                    render={({ field }) => (
                      <FormItem label="Visibility" error={errors.visibility?.message}>
                        <Select {...field} options={VISIBILITY_OPTIONS} />
                      </FormItem>
                    )}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <Controller
                    control={control}
                    name="defaultIssueType"
                    render={({ field }) => (
                      <FormItem label="Default issue type" error={errors.defaultIssueType?.message}>
                        <Select {...field} options={ISSUE_TYPE_OPTIONS} />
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
                Create project
              </Button>
            </Flex>
          </form>
        </DashboardCard>
      </Flex>
    </div>
  );
}
