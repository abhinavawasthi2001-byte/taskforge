'use client';

import { useParams } from 'next/navigation';

import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { SprintHeader, StandupPanel } from '@/components/sprint';
import { useAuth } from '@/contexts/AuthContext';
import { useProject } from '@/hooks/useProject';
import { useSprint } from '@/hooks/useSprint';
import { useSprintStandups } from '@/hooks/useSprintStandups';
import { sprintApi } from '@/services/sprint.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/** Daily Standup — today's yesterday/today/blockers entries, plus a real, computed "suggest from my activity" draft. */
export default function SprintStandupPage() {
  const { id: workspaceId, projectId, boardId, sprintId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
    sprintId: string;
  }>();
  const { user } = useAuth();
  const { data: project } = useProject(projectId);
  const { data: sprint } = useSprint(sprintId);
  const today = new Date().toISOString().slice(0, 10);
  const { data: standups, isLoading, refetch } = useSprintStandups(sprintId, today);

  const canManage = project?.myPermissions.includes('sprint:manage') ?? false;
  const myStandup = standups?.find((standup) => standup.user.id === user?.id) ?? null;

  if (isLoading || !sprint) {
    return <Loader />;
  }

  return (
    <div>
      <SprintHeader
        sprint={sprint}
        workspaceId={workspaceId}
        projectId={projectId}
        boardId={boardId}
        active="standup"
        canManage={canManage}
      />

      <div style={{ marginTop: 12 }}>
        <StandupPanel
          standups={standups ?? []}
          myStandup={myStandup}
          onSuggest={() => sprintApi.suggestStandup(sprintId)}
          onSubmit={async (values) => {
            try {
              await sprintApi.upsertStandup(sprintId, { ...values, date: today });
              messageHelper.success('Standup saved');
              refetch();
            } catch (error) {
              messageHelper.error(getErrorMessage(error));
            }
          }}
        />
      </div>
    </div>
  );
}
