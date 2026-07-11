import type { BoardCardDto } from '@/interfaces/board.interface';
import type { SprintActivityAction, SprintStatus } from '@/constants/sprint.constants';
import type { CursorPageDto, UserSummaryDto } from '@/interfaces/issue.interface';

export type { CursorPageDto, UserSummaryDto };

export interface SprintDto {
  id: string;
  workspaceId: string;
  projectId: string;
  boardId: string;
  name: string;
  goal: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  status: SprintStatus;
  storyPointCapacity: number | null;
  workingDays: number | null;
  order: number;
  isArchived: boolean;
  archivedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdBy: UserSummaryDto;
  /** Resolved via `SprintIssue` + `Issue` at read time — not stored on the Sprint doc itself. */
  issueCount: number;
  totalStoryPoints: number;
  completedStoryPoints: number;
  createdAt: string;
  updatedAt: string;
}

export interface SprintGoalDto {
  id: string;
  sprintId: string;
  text: string;
  isCompleted: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Sprint Planning's two columns (Backlog / This Sprint) reuse Phase 6's
 * `BoardCardDto` verbatim — a planning card needs exactly the same
 * fields a Kanban card does (key/title/type/status/priority/labels/
 * assignee/points/dates/checklist/attachment/comment/watcher counts),
 * so there's no reason to define a second, near-identical card shape.
 */
export interface SprintPlanningDataDto {
  sprint: SprintDto;
  backlogIssues: BoardCardDto[];
  sprintIssues: BoardCardDto[];
  capacity: {
    storyPointCapacity: number | null;
    committedPoints: number;
    issueCount: number;
    isOverloaded: boolean;
  };
}

export interface SprintActivityDto {
  id: string;
  action: SprintActivityAction;
  metadata: Record<string, unknown>;
  actor: UserSummaryDto | null;
  createdAt: string;
}

export interface VelocityTrendEntryDto {
  sprintId: string;
  sprintName: string;
  committedPoints: number;
  completedPoints: number;
  completedAt: string;
}

export interface SprintVelocityDto {
  /** `null` once the sprint has completed — the historical row in `history` is authoritative from then on. */
  currentSprint: { committedPoints: number; completedPointsSoFar: number } | null;
  history: VelocityTrendEntryDto[];
  averageVelocity: number;
  /** Average of the most recent 3 completed sprints — a simple, honest forecast, not a fitted model. */
  forecastVelocity: number;
}

export interface SprintDashboardDto {
  sprint: SprintDto;
  goals: SprintGoalDto[];
  progress: {
    totalIssues: number;
    completedIssues: number;
    remainingIssues: number;
    totalPoints: number;
    completedPoints: number;
    remainingPoints: number;
    percentComplete: number;
  };
  blockedIssues: BoardCardDto[];
  capacity: { storyPointCapacity: number | null; committedPoints: number; isOverloaded: boolean };
  velocity: SprintVelocityDto;
  recentActivity: SprintActivityDto[];
  upcomingDeadlines: BoardCardDto[];
}

export interface BurndownPointDto {
  /** `YYYY-MM-DD`. */
  date: string;
  idealRemaining: number;
  actualRemaining: number;
}

export interface BurndownDto {
  points: BurndownPointDto[];
  totalCommittedPoints: number;
}

export interface BurnupPointDto {
  date: string;
  completedPoints: number;
  scopePoints: number;
  idealCompletedPoints: number;
}

export interface BurnupDto {
  points: BurnupPointDto[];
}

export interface RetrospectiveItemDto {
  id: string;
  category: 'went_well' | 'needs_improvement' | 'action_item';
  text: string;
  /** `null` when `SprintRetrospective.isAnonymous` — the author is still stored, just never surfaced in this DTO. */
  author: UserSummaryDto | null;
  isActionDone: boolean;
  voteCount: number;
  hasVoted: boolean;
  createdAt: string;
}

export interface SprintRetrospectiveDto {
  id: string;
  sprintId: string;
  isAnonymous: boolean;
  items: RetrospectiveItemDto[];
  createdAt: string;
  updatedAt: string;
}

export interface SprintStandupDto {
  id: string;
  sprintId: string;
  user: UserSummaryDto;
  date: string;
  yesterday: string;
  today: string;
  blockers: string;
  createdAt: string;
  updatedAt: string;
}

export interface StandupDayDto {
  date: string;
  entries: SprintStandupDto[];
}

/** A real, computed suggestion (recent issue activity), not an LLM-generated one — see `sprint.service.ts#suggestStandup`. */
export interface StandupSuggestionDto {
  yesterday: string;
  today: string;
}
