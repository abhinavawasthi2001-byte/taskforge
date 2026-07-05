'use client';

import { Flex, Typography } from 'antd';
import { Archive } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { Tag } from '@/components/ui/Tag';
import { FavoriteButton } from '@/components/project/FavoriteButton';
import { PinButton } from '@/components/project/PinButton';
import { ProjectAvatar } from '@/components/project/ProjectAvatar';
import { ProjectLifecycleStatusBadge } from '@/components/project/ProjectLifecycleStatusBadge';
import { ProjectRoleBadge } from '@/components/project/ProjectRoleBadge';
import type { Project } from '@/types/project.types';

interface ProjectCardProps {
  project: Project;
  onClick?: () => void;
  onToggleFavorite?: () => void;
  onTogglePin?: () => void;
  isTogglingFavorite?: boolean;
  isTogglingPin?: boolean;
}

/** Grid card for the Projects List page — key, name, role, status, favorite/pin controls. */
export function ProjectCard({
  project,
  onClick,
  onToggleFavorite,
  onTogglePin,
  isTogglingFavorite,
  isTogglingPin,
}: ProjectCardProps) {
  return (
    <Card
      hoverable
      onClick={onClick}
      style={{
        borderRadius: 'var(--tf-radius-card)',
        border: '1px solid var(--tf-color-border)',
        cursor: onClick ? 'pointer' : 'default',
      }}
      styles={{ body: { padding: 'var(--tf-space-5)' } }}
    >
      <Flex vertical gap={12}>
        <Flex align="center" justify="space-between">
          <ProjectAvatar project={project} size={44} />
          <Flex align="center" gap={2}>
            {project.status === 'archived' && (
              <Archive
                size={16}
                style={{ color: 'var(--tf-color-text-tertiary)', marginRight: 6 }}
              />
            )}
            {onToggleFavorite && (
              <FavoriteButton
                isFavorite={project.isFavorite}
                onToggle={onToggleFavorite}
                loading={isTogglingFavorite}
              />
            )}
            {onTogglePin && (
              <PinButton
                isPinned={project.isPinned}
                onToggle={onTogglePin}
                loading={isTogglingPin}
              />
            )}
          </Flex>
        </Flex>

        <Flex vertical gap={2}>
          <Flex align="center" gap={8}>
            <Typography.Text strong ellipsis style={{ fontSize: 15 }}>
              {project.name}
            </Typography.Text>
            <Tag style={{ margin: 0, fontSize: 11 }}>{project.key}</Tag>
          </Flex>
          <Typography.Text type="secondary" ellipsis style={{ fontSize: 12.5 }}>
            {project.description || 'No description'}
          </Typography.Text>
        </Flex>

        <Flex align="center" gap={8} wrap="wrap">
          <ProjectRoleBadge role={project.myRole} />
          <ProjectLifecycleStatusBadge status={project.status} />
        </Flex>
      </Flex>
    </Card>
  );
}
