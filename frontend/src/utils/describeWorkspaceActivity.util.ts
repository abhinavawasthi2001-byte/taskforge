import type { WorkspaceActivity } from '@/types/workspace.types';

/** Human-readable phrase for each dot-namespaced action the backend logs — see workspace*.service.ts's `log()` calls. */
const ACTION_TEMPLATES: Record<string, string> = {
  'workspace.created': 'created this workspace',
  'workspace.archived': 'archived this workspace',
  'workspace.restored': 'restored this workspace',
  'workspace.ownership_transferred': 'transferred workspace ownership',
  'member.invited': 'invited {email} to the workspace',
  'member.invitation_resent': 'resent an invitation to {email}',
  'member.joined': 'joined the workspace',
  'member.role_changed': "changed a member's role",
  'member.status_changed': "changed a member's status",
  'member.removed': 'removed a member from the workspace',
};

/** Renders an activity's actor + a plain-English description of `action`, filling in `{field}` placeholders from `metadata`. */
export function describeWorkspaceActivity(activity: WorkspaceActivity): string {
  const template = ACTION_TEMPLATES[activity.action] ?? activity.action;
  return template.replace(/\{(\w+)\}/g, (_match, field: string) => {
    const value = activity.metadata[field];
    return typeof value === 'string' ? value : _match;
  });
}
