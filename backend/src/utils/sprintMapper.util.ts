import type {
  BurndownDto,
  BurnupDto,
  RetrospectiveItemDto,
  SprintActivityDto,
  SprintDto,
  SprintGoalDto,
  SprintRetrospectiveDto,
  SprintStandupDto,
} from '@/interfaces/sprint.interface';
import { toUserSummaryDto } from '@/utils/issueMapper.util';
import type { IRetrospectiveItem, ISprintRetrospective } from '@/models/sprintRetrospective.model';
import type { ISprint } from '@/models/sprint.model';
import type { ISprintGoal } from '@/models/sprintGoal.model';
import type { ISprintStandup } from '@/models/sprintStandup.model';
import type { IUser } from '@/models/user.model';
import type { SprintActivityWithActor } from '@/repositories/sprintActivity.repository';

export function toSprintDto(
  sprint: ISprint,
  createdBy: IUser,
  counts: { issueCount: number; totalStoryPoints: number; completedStoryPoints: number },
): SprintDto {
  return {
    id: sprint._id.toString(),
    workspaceId: sprint.workspaceId.toString(),
    projectId: sprint.projectId.toString(),
    boardId: sprint.boardId.toString(),
    name: sprint.name,
    goal: sprint.goal,
    description: sprint.description,
    startDate: sprint.startDate ? sprint.startDate.toISOString() : null,
    endDate: sprint.endDate ? sprint.endDate.toISOString() : null,
    status: sprint.status,
    storyPointCapacity: sprint.storyPointCapacity,
    workingDays: sprint.workingDays,
    order: sprint.order,
    isArchived: sprint.isArchived,
    archivedAt: sprint.archivedAt ? sprint.archivedAt.toISOString() : null,
    completedAt: sprint.completedAt ? sprint.completedAt.toISOString() : null,
    cancelledAt: sprint.cancelledAt ? sprint.cancelledAt.toISOString() : null,
    createdBy: toUserSummaryDto(createdBy),
    issueCount: counts.issueCount,
    totalStoryPoints: counts.totalStoryPoints,
    completedStoryPoints: counts.completedStoryPoints,
    createdAt: sprint.createdAt.toISOString(),
    updatedAt: sprint.updatedAt.toISOString(),
  };
}

export function toSprintGoalDto(goal: ISprintGoal): SprintGoalDto {
  return {
    id: goal._id.toString(),
    sprintId: goal.sprintId.toString(),
    text: goal.text,
    isCompleted: goal.isCompleted,
    order: goal.order,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
  };
}

export function toSprintActivityDto(activity: SprintActivityWithActor): SprintActivityDto {
  return {
    id: activity._id.toString(),
    action: activity.action,
    metadata: activity.metadata,
    actor: activity.actorUserId
      ? {
          id: activity.actorUserId._id.toString(),
          firstName: activity.actorUserId.firstName,
          lastName: activity.actorUserId.lastName,
          email: '',
          avatarUrl: activity.actorUserId.avatarUrl,
        }
      : null,
    createdAt: activity.createdAt.toISOString(),
  };
}

export function toRetrospectiveItemDto(
  item: IRetrospectiveItem,
  author: IUser | null,
  requestingUserId: string,
  isAnonymous: boolean,
): RetrospectiveItemDto {
  return {
    id: item._id.toString(),
    category: item.category,
    text: item.text,
    author: isAnonymous ? null : author ? toUserSummaryDto(author) : null,
    isActionDone: item.isActionDone,
    voteCount: item.voterIds.length,
    hasVoted: item.voterIds.some((id) => id.toString() === requestingUserId),
    createdAt: item.createdAt.toISOString(),
  };
}

export function toSprintRetrospectiveDto(
  retro: ISprintRetrospective,
  itemAuthors: Map<string, IUser>,
  requestingUserId: string,
): SprintRetrospectiveDto {
  return {
    id: retro._id.toString(),
    sprintId: retro.sprintId.toString(),
    isAnonymous: retro.isAnonymous,
    items: retro.items.map((item) =>
      toRetrospectiveItemDto(
        item,
        item.authorId ? (itemAuthors.get(item.authorId.toString()) ?? null) : null,
        requestingUserId,
        retro.isAnonymous,
      ),
    ),
    createdAt: retro.createdAt.toISOString(),
    updatedAt: retro.updatedAt.toISOString(),
  };
}

export function toSprintStandupDto(standup: ISprintStandup, user: IUser): SprintStandupDto {
  return {
    id: standup._id.toString(),
    sprintId: standup.sprintId.toString(),
    user: toUserSummaryDto(user),
    date: standup.date.toISOString().slice(0, 10),
    yesterday: standup.yesterday,
    today: standup.today,
    blockers: standup.blockers,
    createdAt: standup.createdAt.toISOString(),
    updatedAt: standup.updatedAt.toISOString(),
  };
}

export function toBurndownDto(
  points: { date: string; idealRemaining: number; actualRemaining: number }[],
  totalCommittedPoints: number,
): BurndownDto {
  return { points, totalCommittedPoints };
}

export function toBurnupDto(
  points: { date: string; completedPoints: number; scopePoints: number; idealCompletedPoints: number }[],
): BurnupDto {
  return { points };
}
