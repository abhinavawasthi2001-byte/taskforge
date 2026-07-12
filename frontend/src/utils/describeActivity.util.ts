import type { ActivityEntry } from '@/types/notification.types';

function meta(entry: ActivityEntry, key: string): string | null {
  const value = entry.metadata[key];
  return typeof value === 'string' && value ? value : null;
}

/**
 * Unified Activity feed rows → human sentences, rendered from the display
 * ingredients frozen into `metadata` at write time (issue key, names,
 * from/to) — no lookups, and a sentence never silently changes after the
 * referenced entity is renamed/deleted. Sibling of the per-entity
 * describe utils (`describeWorkspaceActivity` etc.), which keep serving
 * their own per-entity timelines.
 */
export function describeActivity(entry: ActivityEntry): string {
  const issueKey = meta(entry, 'key');
  const issueRef = issueKey ? `${issueKey}` : 'an issue';

  switch (entry.action) {
    case 'issue.created':
      return `created ${issueRef}`;
    case 'issue.updated':
      return `updated ${issueRef}`;
    case 'issue.status_changed': {
      const from = meta(entry, 'from');
      const to = meta(entry, 'to');
      return from && to
        ? `moved ${issueRef} from ${from} to ${to}`
        : `changed the status of ${issueRef}`;
    }
    case 'issue.priority_changed': {
      const to = meta(entry, 'to');
      return to ? `set the priority of ${issueRef} to ${to}` : `changed the priority of ${issueRef}`;
    }
    case 'comment.added':
      return `commented on ${issueRef}`;
    case 'attachment.uploaded': {
      const fileName = meta(entry, 'fileName');
      return fileName ? `attached ${fileName} to ${issueRef}` : `uploaded an attachment to ${issueRef}`;
    }
    case 'member.added': {
      const projectName = meta(entry, 'projectName');
      if (entry.metadata.joined === true) return 'joined the workspace';
      return projectName ? `added a member to ${projectName}` : 'added a member';
    }
    case 'member.removed': {
      const projectName = meta(entry, 'projectName');
      return projectName ? `removed a member from ${projectName}` : 'removed a member';
    }
    case 'sprint.started':
      return `started sprint “${meta(entry, 'sprintName') ?? 'a sprint'}”`;
    case 'sprint.completed':
      return `completed sprint “${meta(entry, 'sprintName') ?? 'a sprint'}”`;
    case 'board.updated':
      return `updated board “${meta(entry, 'boardName') ?? 'a board'}”`;
    case 'project.updated':
      return `updated project “${meta(entry, 'projectName') ?? 'a project'}”`;
    case 'workspace.updated':
      return 'updated the workspace settings';
    default:
      return entry.action;
  }
}
