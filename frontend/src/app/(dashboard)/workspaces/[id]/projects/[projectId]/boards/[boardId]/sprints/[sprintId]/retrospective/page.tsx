'use client';

import { useParams } from 'next/navigation';

import { Loader } from '@/components/ui/Loader';
import { messageHelper } from '@/components/ui/messageHelper';
import { RetrospectiveBoard, SprintHeader } from '@/components/sprint';
import { useProject } from '@/hooks/useProject';
import { useSprint } from '@/hooks/useSprint';
import { useSprintRetrospective } from '@/hooks/useSprintRetrospective';
import { sprintApi } from '@/services/sprint.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

/** Retrospective — Went Well / Needs Improvement / Action Items, with voting and optional anonymous mode. Participating needs no permission beyond project membership; only toggling anonymity requires `sprint:manage`. */
export default function SprintRetrospectivePage() {
  const { id: workspaceId, projectId, boardId, sprintId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
    sprintId: string;
  }>();
  const { data: project } = useProject(projectId);
  const { data: sprint } = useSprint(sprintId);
  const { data: retrospective, isLoading, refetch } = useSprintRetrospective(sprintId);

  const canManage = project?.myPermissions.includes('sprint:manage') ?? false;

  const runMutation = async (mutation: Promise<unknown>) => {
    try {
      await mutation;
      refetch();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  if (isLoading || !sprint || !retrospective) {
    return <Loader />;
  }

  return (
    <div>
      <SprintHeader
        sprint={sprint}
        workspaceId={workspaceId}
        projectId={projectId}
        boardId={boardId}
        active="retrospective"
        canManage={canManage}
      />

      <div style={{ marginTop: 12 }}>
        <RetrospectiveBoard
          retrospective={retrospective}
          canManage={canManage}
          onToggleAnonymous={(isAnonymous) =>
            runMutation(sprintApi.setRetrospectiveAnonymous(sprintId, isAnonymous))
          }
          onAddItem={(category, text) =>
            runMutation(sprintApi.addRetrospectiveItem(sprintId, { category, text }))
          }
          onRemoveItem={(itemId) => runMutation(sprintApi.removeRetrospectiveItem(sprintId, itemId))}
          onToggleActionDone={(itemId, isActionDone) =>
            runMutation(sprintApi.setRetrospectiveItemActionDone(sprintId, itemId, isActionDone))
          }
          onToggleVote={(itemId) => runMutation(sprintApi.toggleRetrospectiveVote(sprintId, itemId))}
        />
      </div>
    </div>
  );
}
