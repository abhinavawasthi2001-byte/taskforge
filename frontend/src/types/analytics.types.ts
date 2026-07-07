export interface DashboardWidget {
  id: string;
  type: string;
  title: string;
  w: number;
  h: number;
  x: number;
  y: number;
  filters: Record<string, any>;
}

export interface Dashboard {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  userId: string;
  title: string;
  widgets: DashboardWidget[];
  isFavorite: boolean;
  visibility: 'public' | 'private' | 'workspace';
  createdAt: string;
  updatedAt: string;
}

export interface SavedReport {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  userId: string;
  title: string;
  type: string;
  filters: Record<string, any>;
  createdAt: string;
}

export interface ScheduledReport {
  id: string;
  workspaceId: string;
  reportId: string;
  userId: string;
  schedule: 'daily' | 'weekly' | 'monthly';
  recipients: string[];
  lastRun: string | null;
}

export interface WorkspaceSummary {
  total: number;
  open: number;
  inProgress: number;
  completed: number;
  highPriority: number;
  mediumPriority: number;
  lowPriority: number;
  statusDistribution: Record<string, number>;
  priorityDistribution: Record<string, number>;
}

export interface ProjectVelocity {
  sprintName: string;
  committed: number;
  completed: number;
}

export interface UserWorkload {
  userId: string;
  username: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  totalIssues: number;
  totalPoints: number;
  estimatedHours: number;
}

export interface BurndownPoint {
  day: number;
  date: string;
  ideal: number;
  actual: number;
}

export interface BurndownData {
  sprintId: string;
  sprintName: string;
  totalPointsCommitted: number;
  dataPoints: BurndownPoint[];
}

export interface BurnupPoint {
  day: number;
  date: string;
  totalScope: number;
  completedScope: number;
}

export interface BurnupData {
  sprintId: string;
  sprintName: string;
  dataPoints: BurnupPoint[];
}
