import type { BoardCard } from '@/types/board.types';
import type { UserSummary } from '@/types/issue.types';

export const SPRINT_STATUSES = ['planning', 'active', 'completed', 'cancelled'] as const;
export type SprintStatus = (typeof SPRINT_STATUSES)[number];

export const RETROSPECTIVE_ITEM_CATEGORIES = ['went_well', 'needs_improvement', 'action_item'] as const;
export type RetrospectiveItemCategory = (typeof RETROSPECTIVE_ITEM_CATEGORIES)[number];

export const SPRINT_ACTIVITY_ACTIONS = [
  'sprint.created',
  'sprint.updated',
  'sprint.started',
  'sprint.completed',
  'sprint.reopened',
  'sprint.cancelled',
  'sprint.archived',
  'sprint.restored',
  'sprint.duplicated',
  'issue.added',
  'issue.removed',
  'goal.added',
  'goal.updated',
  'goal.removed',
] as const;
export type SprintActivityAction = (typeof SPRINT_ACTIVITY_ACTIONS)[number];

/** Mirrors the backend's `SprintDto` exactly. */
export interface Sprint {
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
  createdBy: UserSummary;
  issueCount: number;
  totalStoryPoints: number;
  completedStoryPoints: number;
  createdAt: string;
  updatedAt: string;
}

export interface SprintGoal {
  id: string;
  sprintId: string;
  text: string;
  isCompleted: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Sprint Planning's two columns (Backlog / This Sprint) reuse `BoardCard`
 * verbatim — a planning card needs exactly the same fields a Kanban card
 * does, so there's no reason for a second, near-identical card shape.
 */
export interface SprintPlanningData {
  sprint: Sprint;
  backlogIssues: BoardCard[];
  sprintIssues: BoardCard[];
  capacity: {
    storyPointCapacity: number | null;
    committedPoints: number;
    issueCount: number;
    isOverloaded: boolean;
  };
}

export interface SprintActivity {
  id: string;
  action: SprintActivityAction;
  metadata: Record<string, unknown>;
  actor: UserSummary | null;
  createdAt: string;
}

export interface VelocityTrendEntry {
  sprintId: string;
  sprintName: string;
  committedPoints: number;
  completedPoints: number;
  completedAt: string;
}

export interface SprintVelocity {
  currentSprint: { committedPoints: number; completedPointsSoFar: number } | null;
  history: VelocityTrendEntry[];
  averageVelocity: number;
  forecastVelocity: number;
}

export interface SprintDashboard {
  sprint: Sprint;
  goals: SprintGoal[];
  progress: {
    totalIssues: number;
    completedIssues: number;
    remainingIssues: number;
    totalPoints: number;
    completedPoints: number;
    remainingPoints: number;
    percentComplete: number;
  };
  blockedIssues: BoardCard[];
  capacity: { storyPointCapacity: number | null; committedPoints: number; isOverloaded: boolean };
  velocity: SprintVelocity;
  recentActivity: SprintActivity[];
  upcomingDeadlines: BoardCard[];
}

export interface BurndownPoint {
  date: string;
  idealRemaining: number;
  actualRemaining: number;
}

export interface Burndown {
  points: BurndownPoint[];
  totalCommittedPoints: number;
}

export interface BurnupPoint {
  date: string;
  completedPoints: number;
  scopePoints: number;
  idealCompletedPoints: number;
}

export interface Burnup {
  points: BurnupPoint[];
}

export interface RetrospectiveItem {
  id: string;
  category: RetrospectiveItemCategory;
  text: string;
  /** `null` when the retrospective is anonymous — see `SprintRetrospective.isAnonymous`. */
  author: UserSummary | null;
  isActionDone: boolean;
  voteCount: number;
  hasVoted: boolean;
  createdAt: string;
}

export interface SprintRetrospective {
  id: string;
  sprintId: string;
  isAnonymous: boolean;
  items: RetrospectiveItem[];
  createdAt: string;
  updatedAt: string;
}

export interface SprintStandup {
  id: string;
  sprintId: string;
  user: UserSummary;
  date: string;
  yesterday: string;
  today: string;
  blockers: string;
  createdAt: string;
  updatedAt: string;
}

/** A real, computed draft (recent issue activity) — never a fabricated/AI-generated summary. */
export interface StandupSuggestion {
  yesterday: string;
  today: string;
}
