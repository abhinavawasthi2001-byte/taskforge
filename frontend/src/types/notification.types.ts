import type { PopulatedIssue } from './board.types';

export interface Notification {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  projectId: string | null;
  title: string;
  message: string;
  type: string;
  targetType: 'issue' | 'project' | 'sprint' | 'release' | 'workspace' | 'announcement';
  targetId: string;
  isRead: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectPreference {
  projectId: string;
  email: boolean;
  push: boolean;
  inApp: boolean;
  type: 'all' | 'mentions_only' | 'assigned_only' | 'none';
}

export interface NotificationPreference {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  globalEmail: boolean;
  globalPush: boolean;
  globalInApp: boolean;
  projectPreferences: ProjectPreference[];
  digest: 'none' | 'daily' | 'weekly';
}

export interface Activity {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  issueId: string | null;
  userId: {
    _id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  type: string;
  details: Record<string, unknown>;
  description: string;
  createdAt: string;
}

export interface Announcement {
  id: string;
  _id?: string;
  workspaceId: string;
  projectId: string | null;
  userId: {
    _id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
  };
  title: string;
  content: string;
  isPinned: boolean;
  pinnedUntil: string | null;
  createdAt: string;
}

export interface Inbox {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  issueId: PopulatedIssue;
  isStarred: boolean;
  isRead: boolean;
  isArchived: boolean;
  type: 'assigned' | 'mention' | 'watching' | 'unread';
  updatedAt: string;
}
