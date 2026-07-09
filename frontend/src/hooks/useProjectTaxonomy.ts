import { useMemo } from 'react';

import { useProjectLabels } from '@/hooks/useProjectLabels';
import { useProjectPriorities } from '@/hooks/useProjectPriorities';
import { useProjectStatuses } from '@/hooks/useProjectStatuses';
import type { ProjectLabel, ProjectPriority, ProjectStatusItem } from '@/types/project.types';

/**
 * Combines a project's statuses/priorities/labels (Phase 4) into id-keyed
 * maps — Issue DTOs only carry `statusId`/`priorityId`/`labelIds` (see
 * `docs/phase-5-issues.md` on why), so every issue-rendering component
 * resolves display data from these maps instead of the backend
 * re-embedding names/colors on every issue.
 */
export function useProjectTaxonomy(projectId: string | null) {
  const statuses = useProjectStatuses(projectId);
  const priorities = useProjectPriorities(projectId);
  const labels = useProjectLabels(projectId);

  const statusesById = useMemo(
    () => new Map((statuses.data ?? []).map((status) => [status.id, status])),
    [statuses.data],
  );
  const prioritiesById = useMemo(
    () => new Map((priorities.data ?? []).map((priority) => [priority.id, priority])),
    [priorities.data],
  );
  const labelsById = useMemo(
    () => new Map((labels.data ?? []).map((label) => [label.id, label])),
    [labels.data],
  );

  return {
    statuses: statuses.data ?? ([] as ProjectStatusItem[]),
    priorities: priorities.data ?? ([] as ProjectPriority[]),
    labels: labels.data ?? ([] as ProjectLabel[]),
    statusesById,
    prioritiesById,
    labelsById,
    isLoading: statuses.isLoading || priorities.isLoading || labels.isLoading,
  };
}
