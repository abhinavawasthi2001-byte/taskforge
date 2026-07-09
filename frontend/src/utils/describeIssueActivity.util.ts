import type { IssueActivity } from '@/types/issue.types';

/** Human-readable phrase for each dot-namespaced action `issue*.service.ts` logs. */
export function describeIssueActivity(activity: IssueActivity): string {
  const metadata = activity.metadata;

  switch (activity.action) {
    case 'issue.created':
      return 'created this issue';
    case 'issue.updated': {
      const fields = Array.isArray(metadata.fields) ? (metadata.fields as string[]) : [];
      if (fields.length === 0) return 'updated this issue';
      if (fields.length === 1) return `updated ${fields[0]}`;
      return `updated ${fields.length} fields`;
    }
    case 'issue.archived':
      return 'archived this issue';
    case 'issue.restored':
      return 'restored this issue';
    case 'issue.moved':
      return `moved this issue from ${String(metadata.fromKey ?? '')} to ${String(metadata.toKey ?? '')}`;
    case 'issue.type_converted':
      return `changed the issue type from ${String(metadata.from ?? '')} to ${String(metadata.to ?? '')}`;
    case 'issue.merged':
      return `merged this issue into ${String(metadata.intoKey ?? '')}`;
    case 'issue.merge_received':
      return `merged ${String(metadata.fromKey ?? '')} into this issue`;
    case 'issue.comment_added':
      return 'added a comment';
    case 'issue.attachment_added':
      return `uploaded ${String(metadata.fileName ?? 'a file')}`;
    case 'issue.time_logged':
      return `logged ${String(metadata.minutes ?? 0)} minutes`;
    case 'issue.relation_added':
      return `linked this issue as ${String(metadata.type ?? '').replaceAll('_', ' ')} to ${String(metadata.relatedKey ?? '')}`;
    default:
      return activity.action;
  }
}
