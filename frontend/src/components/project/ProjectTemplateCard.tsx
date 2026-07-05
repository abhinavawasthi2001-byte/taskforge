'use client';

import { Flex, Typography } from 'antd';
import {
  Bug,
  Code2,
  FileText,
  Handshake,
  Headset,
  Map,
  Megaphone,
  Settings2,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { Card } from '@/components/ui/Card';
import type { ProjectTemplate } from '@/types/project.types';

/** Maps each seeded template's `icon` field (a lucide icon name) to its component — see backend's projectTemplates.constants.ts. */
const ICONS: Record<string, LucideIcon> = {
  FileText,
  Code2,
  Bug,
  Megaphone,
  Users,
  Map,
  Headset,
  Handshake,
  Settings2,
};

interface ProjectTemplateCardProps {
  template: ProjectTemplate;
  selected: boolean;
  onSelect: () => void;
}

export function ProjectTemplateCard({ template, selected, onSelect }: ProjectTemplateCardProps) {
  const Icon = ICONS[template.icon] ?? FileText;

  return (
    <Card
      hoverable
      onClick={onSelect}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: selected ? '2px solid var(--tf-color-primary)' : '1px solid var(--tf-color-border)',
        cursor: 'pointer',
      }}
      styles={{ body: { padding: 'var(--tf-space-4)' } }}
    >
      <Flex vertical gap={10}>
        <Flex
          align="center"
          justify="center"
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'var(--tf-color-primary-soft)',
            color: 'var(--tf-color-primary)',
          }}
        >
          <Icon size={18} />
        </Flex>
        <Flex vertical gap={2}>
          <Typography.Text strong style={{ fontSize: 13.5 }}>
            {template.name}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {template.description}
          </Typography.Text>
        </Flex>
        <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
          {template.labelCount} labels · {template.statusCount} statuses
        </Typography.Text>
      </Flex>
    </Card>
  );
}
