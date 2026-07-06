export type SprintStatus = 'planning' | 'active' | 'completed' | 'cancelled';

export interface Sprint {
  id: string;
  _id?: string;
  projectId: string;
  workspaceId: string;
  name: string;
  goal: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  durationWeeks: number;
  status: SprintStatus;
  capacityPoints: number;
  velocityCompletedPoints: number | null;
  workingDaysCount: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SprintIssue {
  id: string;
  sprintId: string;
  issueId: string;
  addedAt: string;
  addedMidSprint: boolean;
  removedAt: string | null;
  removedMidSprint: boolean;
  completedAt: string | null;
  initialPoints: number | null;
  finalPoints: number | null;
}

export interface SprintGoal {
  id: string;
  sprintId: string;
  title: string;
  isCompleted: boolean;
  progressPercentage: number;
}

export interface SprintStatistics {
  totalIssues: number;
  totalPoints: number;
  completedPoints: number;
  blockedCount: number;
  progressPercentage: number;
  capacityUtilization: number;
}

export interface SprintDashboardData {
  sprint: Sprint;
  statistics: SprintStatistics;
}

// ── Analytics ────────────────────────────────────────────────────────────────

export interface BurndownDataPoint {
  day: number;
  date: string;
  ideal: number;
  actual: number;
}

export interface BurndownResult {
  sprintId: string;
  sprintName: string;
  totalPointsCommitted: number;
  dataPoints: BurndownDataPoint[];
}

export interface BurnupDataPoint {
  day: number;
  date: string;
  totalScope: number;
  completedScope: number;
}

export interface BurnupResult {
  sprintId: string;
  sprintName: string;
  dataPoints: BurnupDataPoint[];
}

export interface ProjectVelocityStats {
  averageVelocity: number;
  velocitiesCount: number;
  velocityTrend: Array<{
    sprintId: string;
    committed: number;
    completed: number;
  }>;
  forecastVelocity: number;
}

// ── Retro & Standups ─────────────────────────────────────────────────────────

export type RetroCategory = 'went_well' | 'needs_improvement' | 'action_items';

export interface RetroComment {
  id?: string;
  _id?: string;
  userId: string;
  username: string;
  avatarUrl: string | null;
  content: string;
  createdAt: string;
}

export interface SprintRetrospective {
  id: string;
  _id?: string;
  sprintId: string;
  projectId: string;
  userId: {
    _id: string;
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  category: RetroCategory;
  content: string;
  votes: string[];
  isAnonymous: boolean;
  comments: RetroComment[];
  createdAt: string;
}

export interface SprintStandup {
  id: string;
  sprintId: string;
  userId: {
    _id: string;
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  yesterday: string;
  today: string;
  blockers: string;
  date: string;
  createdAt: string;
}

// ── Version & Releases ───────────────────────────────────────────────────────

export type VersionStatus = 'unreleased' | 'released' | 'archived';

export interface Version {
  id: string;
  _id?: string;
  projectId: string;
  name: string;
  description: string;
  status: VersionStatus;
  startDate: string | null;
  releaseDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ReleaseStatus = 'upcoming' | 'released' | 'cancelled';

export interface Release {
  id: string;
  _id?: string;
  projectId: string;
  versionId: Version | null;
  name: string;
  description: string;
  targetDate: string | null;
  releasedAt: string | null;
  status: ReleaseStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReleaseNote {
  id: string;
  releaseId: string;
  content: string;
  publishedAt: string | null;
}
