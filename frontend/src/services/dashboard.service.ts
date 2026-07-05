import type { DashboardSummary } from '@/types/dashboard.types';

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

/**
 * Builds the dashboard's mock summary data. Stands in for a real API call
 * until the Issues/Projects/Sprints domain endpoints exist on the backend —
 * swap this function's body for an `httpClient.get(...)` call once they do;
 * `useDashboardSummary` and every dashboard component stay unchanged since
 * they only depend on the `DashboardSummary` type.
 */
export async function getDashboardSummary(): Promise<DashboardSummary> {
  const summary: DashboardSummary = {
    kpis: [
      {
        id: 'open-issues',
        label: 'Open Issues',
        value: 128,
        icon: 'openIssues',
        accent: 'primary',
        trend: { direction: 'up', percent: 12 },
        sparkline: [4, 6, 5, 7, 6, 8, 9],
      },
      {
        id: 'in-progress',
        label: 'In Progress',
        value: 36,
        icon: 'inProgress',
        accent: 'info',
        trend: { direction: 'up', percent: 8 },
        sparkline: [3, 4, 4, 5, 6, 5, 7],
      },
      {
        id: 'done',
        label: 'Done',
        value: 24,
        icon: 'done',
        accent: 'success',
        trend: { direction: 'up', percent: 16 },
        sparkline: [2, 3, 3, 5, 6, 7, 9],
      },
      {
        id: 'overdue',
        label: 'Overdue',
        value: 7,
        icon: 'overdue',
        accent: 'danger',
        trend: { direction: 'down', percent: 3 },
        sparkline: [9, 8, 8, 7, 6, 6, 5],
      },
      {
        id: 'blocked',
        label: 'Blocked',
        value: 5,
        icon: 'blocked',
        accent: 'warning',
        trend: { direction: 'down', percent: 8 },
        sparkline: [8, 7, 7, 6, 5, 5, 4],
      },
    ],
    recentActivity: [
      {
        id: 'act-1',
        actorName: 'Rohan Mehta',
        actorInitials: 'RM',
        action: 'updated issue',
        target: 'PROJ-102: Fix login error on safari',
        occurredAt: minutesAgo(2),
      },
      {
        id: 'act-2',
        actorName: 'Neha Sharma',
        actorInitials: 'NS',
        action: 'commented on',
        target: 'BUG-245: UI alignment issue in settings',
        occurredAt: minutesAgo(15),
      },
      {
        id: 'act-3',
        actorName: 'You',
        actorInitials: 'YO',
        action: 'created issue',
        target: 'FEAT-312: Dark mode improvements',
        occurredAt: minutesAgo(60),
      },
      {
        id: 'act-4',
        actorName: 'Rahul Verma',
        actorInitials: 'RV',
        action: 'moved issue TASK-98 to',
        target: 'In Progress',
        occurredAt: minutesAgo(120),
      },
    ],
    projectStatusBreakdown: [
      { status: 'Active', count: 8, accent: 'info' },
      { status: 'Planning', count: 4, accent: 'purple' },
      { status: 'On Hold', count: 2, accent: 'warning' },
      { status: 'Completed', count: 4, accent: 'success' },
    ],
    totalProjects: 18,
    assignedIssues: [
      {
        id: 'iss-1',
        key: 'BUG-245',
        type: 'BUG',
        title: 'UI alignment issue in settings page',
        status: 'In Progress',
      },
      {
        id: 'iss-2',
        key: 'TASK-112',
        type: 'TASK',
        title: 'Update API documentation',
        status: 'To Do',
      },
      {
        id: 'iss-3',
        key: 'FEAT-312',
        type: 'FEAT',
        title: 'Dark mode improvements',
        status: 'In Progress',
      },
      {
        id: 'iss-4',
        key: 'STORY-88',
        type: 'STORY',
        title: 'Improve user onboarding flow',
        status: 'In Review',
      },
    ],
    sprint: {
      name: 'Sprint 24',
      isActive: true,
      daysRemaining: 14,
      progressPercent: 68,
      totalIssues: 42,
      completed: 28,
      inProgress: 9,
      toDo: 5,
      blocked: 2,
    },
    deadlines: [
      { id: 'dl-1', title: 'Landing page redesign', dueDate: daysFromNow(3), accent: 'danger' },
      { id: 'dl-2', title: 'API rate limiting', dueDate: daysFromNow(5), accent: 'warning' },
      { id: 'dl-3', title: 'User permissions', dueDate: daysFromNow(7), accent: 'info' },
      { id: 'dl-4', title: 'Email templates', dueDate: daysFromNow(10), accent: 'success' },
    ],
    weeklyActivity: [
      { day: 'Mon', count: 25 },
      { day: 'Tue', count: 45 },
      { day: 'Wed', count: 40 },
      { day: 'Thu', count: 65 },
      { day: 'Fri', count: 90 },
      { day: 'Sat', count: 60 },
      { day: 'Sun', count: 20 },
    ],
  };

  return summary;
}
