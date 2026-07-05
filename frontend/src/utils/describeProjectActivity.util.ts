import type { ProjectActivity } from '@/types/project.types';

/** Human-readable phrase for each dot-namespaced action the backend logs — see project*.service.ts's `log()` calls. */
const ACTION_TEMPLATES: Record<string, string> = {
  'project.created': 'created this project',
  'project.updated': 'updated this project',
  'project.archived': 'archived this project',
  'project.restored': 'restored this project',
  'project.ownership_transferred': 'transferred project ownership',
  'member.added': 'added a member to the project',
  'member.role_changed': "changed a member's role",
  'member.status_changed': "changed a member's status",
  'member.removed': 'removed a member from the project',
};

export function describeProjectActivity(activity: ProjectActivity): string {
  return ACTION_TEMPLATES[activity.action] ?? activity.action;
}
