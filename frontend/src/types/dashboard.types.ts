export type IssueType = 'BUG' | 'TASK' | 'FEAT' | 'STORY';
export type IssueStatus = 'To Do' | 'In Progress' | 'In Review' | 'Done' | 'Blocked';
export type AccentColor = 'primary' | 'info' | 'success' | 'danger' | 'warning' | 'purple';

export interface KpiMetric {
  id: string;
  label: string;
  value: number;
  icon: 'openIssues' | 'inProgress' | 'done' | 'overdue' | 'blocked';
  accent: AccentColor;
  trend: {
    direction: 'up' | 'down';
    percent: number;
  };
  /** Relative trend values for the inline sparkline — no axes/units, shape only. */
  sparkline: number[];
}

export interface ActivityItem {
  id: string;
  actorName: string;
  actorInitials: string;
  action: string;
  target: string;
  /** ISO 8601 timestamp. */
  occurredAt: string;
}

export interface ProjectStatusBreakdown {
  status: 'Active' | 'Planning' | 'On Hold' | 'Completed';
  count: number;
  accent: AccentColor;
}

export interface AssignedIssue {
  id: string;
  key: string;
  type: IssueType;
  title: string;
  status: IssueStatus;
}

export interface SprintSummary {
  name: string;
  isActive: boolean;
  daysRemaining: number;
  progressPercent: number;
  totalIssues: number;
  completed: number;
  inProgress: number;
  toDo: number;
  blocked: number;
}

export interface DeadlineItem {
  id: string;
  title: string;
  /** ISO 8601 date. */
  dueDate: string;
  accent: AccentColor;
}

export interface WeeklyActivityPoint {
  day: string;
  count: number;
}

export interface DashboardSummary {
  kpis: KpiMetric[];
  recentActivity: ActivityItem[];
  projectStatusBreakdown: ProjectStatusBreakdown[];
  totalProjects: number;
  assignedIssues: AssignedIssue[];
  sprint: SprintSummary;
  deadlines: DeadlineItem[];
  weeklyActivity: WeeklyActivityPoint[];
}
